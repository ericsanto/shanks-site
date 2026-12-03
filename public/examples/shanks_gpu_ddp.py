#!/usr/bin/env python3
"""SHANKS: benchmark de treinamento FP32 com uma ou duas GPUs.

Requer PyTorch com CUDA e NCCL, mesma versao nos dois hosts Linux.
Copie este arquivo para ambos os hosts (ou containers com GPU e rede host).
Execute no terminal, nao diretamente como celula do Jupyter.
Esta execucao via torchrun NAO reserva containers nem GPUs no YARN.

Em AMBOS os hosts, escolha a interface ZeroTier local:
    ip -br addr
    export NCCL_SOCKET_IFNAME=nome_da_interface
    export GLOO_SOCKET_IFNAME=nome_da_interface  # substitua pelo nome local exato
    export NCCL_IB_DISABLE=1
    export OMP_NUM_THREADS=2
    export CUDA_VISIBLE_DEVICES=0

Master (use o IP ZeroTier atual do master; endereco didatico; substitua antes de executar):
    torchrun --nnodes=2 --nproc-per-node=1 --node-rank=0 \
      --master-addr=192.0.2.21 --master-port=29500 \
      shanks_gpu_ddp.py --steps=200 --global-batch=1024 --output=duas_gpus.json

Datanode15 (inicie enquanto o master aguarda):
    torchrun --nnodes=2 --nproc-per-node=1 --node-rank=1 \
      --master-addr=192.0.2.21 --master-port=29500 \
      shanks_gpu_ddp.py --steps=200 --global-batch=1024 --output=duas_gpus.json

Baseline: execute em CADA host separadamente, sem outro treino ativo:
    torchrun --standalone --nnodes=1 --nproc-per-node=1 shanks_gpu_ddp.py \
      --steps=200 --global-batch=1024 --output=uma_gpu.json

Mantenha batch GLOBAL, modelo, warmup, steps e seed iguais na comparacao.
Repita cada cenario 3 vezes, com nomes de saida diferentes; compare medianas.
Speedup = tempo_uma_gpu / tempo_duas_gpus; eficiencia = speedup / 2 * 100.
Identifique qual GPU foi a baseline. GPUs diferentes podem limitar o ganho.
Os dados sao sinteticos: este teste mede treino e sincronizacao, sem HDFS,
Spark ou leitura de um dataset real. Nao representa desempenho de producao.
Permita trafego entre os hosts na rede ZeroTier: rendezvous TCP 29500 e
portas TCP de comunicacao NCCL, que podem ser dinamicas.
Se houver falta de VRAM, reduza --global-batch em TODOS os cenarios.
Para um teste maior, aumente --steps; --width aumenta tambem a comunicacao.
"""

import argparse
import json
import os
import platform
import socket
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path

import torch
import torch.distributed as dist
from torch import nn
from torch.nn.parallel import DistributedDataParallel as DDP


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--steps', type=int, default=200)
    parser.add_argument('--warmup', type=int, default=10)
    parser.add_argument('--global-batch', type=int, default=1024)
    parser.add_argument('--width', type=int, default=512)
    parser.add_argument('--depth', type=int, default=4)
    parser.add_argument('--seed', type=int, default=42)
    parser.add_argument('--output', default='resultado_gpu.json')
    args = parser.parse_args()
    if min(args.steps, args.global_batch, args.width, args.depth) < 1 or args.warmup < 0:
        parser.error('steps, batch, width e depth devem ser positivos; warmup >= 0')
    if not torch.cuda.is_available():
        raise RuntimeError('CUDA indisponivel. Verifique PyTorch CUDA e GPU no ambiente.')
    if not dist.is_nccl_available():
        raise RuntimeError('Esta instalacao do PyTorch nao possui NCCL.')
    rank = int(os.environ.get('RANK', '0'))
    world = int(os.environ.get('WORLD_SIZE', '1'))
    local_rank = int(os.environ.get('LOCAL_RANK', '0'))
    if args.global_batch % world:
        parser.error('global-batch deve ser divisivel pela quantidade de GPUs')
    if 'RANK' not in os.environ:
        parser.error('Execute com torchrun. Veja --help para os comandos.')
    torch.cuda.set_device(local_rank)
    device = torch.device('cuda', local_rank)
    dist.init_process_group('nccl', timeout=timedelta(minutes=10))
    try:
        torch.manual_seed(args.seed)
        torch.cuda.manual_seed_all(args.seed)
        # FP32 sem TF32 ou AMP para manter a modalidade explicita.
        torch.backends.cuda.matmul.allow_tf32 = False
        torch.backends.cudnn.allow_tf32 = False
        layers = [nn.Linear(128, args.width), nn.ReLU()]
        for _ in range(args.depth - 1):
            layers.extend([nn.Linear(args.width, args.width), nn.ReLU()])
        layers.append(nn.Linear(args.width, 2))
        raw_model = nn.Sequential(*layers).to(device)
        parameters = sum(p.numel() for p in raw_model.parameters())
        model = DDP(raw_model, device_ids=[local_rank]) if world > 1 else raw_model
        optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
        criterion = nn.CrossEntropyLoss()

        # Mesmo dataset deterministico em cada host. Cada rank seleciona
        # uma fatia diferente do mesmo lote global em cada passo.
        generator = torch.Generator(device='cpu').manual_seed(args.seed + 1)
        size = max(16384, args.global_batch * 4)
        data = torch.randn(size, 128, generator=generator).to(device)
        labels = (data[:, :8].sum(dim=1) > 0).long()
        local_batch = args.global_batch // world
        offsets = torch.arange(local_batch, device=device) + rank * local_batch

        def batch(step):
            indexes = (offsets + step * args.global_batch) % size
            return data[indexes], labels[indexes]

        def train_step(step):
            x, y = batch(step)
            optimizer.zero_grad(set_to_none=True)
            loss = criterion(model(x), y)
            loss.backward()  # DDP sincroniza os gradientes aqui.
            optimizer.step()
            return loss.detach()

        @torch.no_grad()
        def evaluate():
            x, y = batch(0)
            logits = model(x)
            values = torch.stack([criterion(logits, y),
                                  (logits.argmax(1) == y).float().mean()])
            dist.all_reduce(values)
            return (values / world).cpu().tolist()

        props = torch.cuda.get_device_properties(device)
        metadata = {'rank': rank, 'host': socket.gethostname(), 'gpu': props.name,
                    'vram_gib': round(props.total_memory / 2**30, 2),
                    'torch': torch.__version__, 'cuda': torch.version.cuda,
                    'python': platform.python_version(),
                    'nccl_interface': os.getenv('NCCL_SOCKET_IFNAME'),
                    'local_batch': local_batch}
        print('WORKER ' + json.dumps(metadata, ensure_ascii=False), flush=True)
        initial_loss, initial_acc = evaluate()
        for step in range(args.warmup):
            train_step(step)
        # Exclui inicializacao, avaliacao inicial e warmup da medicao.
        torch.cuda.synchronize()
        dist.barrier()
        torch.cuda.reset_peak_memory_stats()
        start = time.perf_counter()
        for step in range(args.steps):
            loss = train_step(args.warmup + step)
            if rank == 0 and (step + 1) % 25 == 0:
                # Nao chama .item() durante a medicao para evitar sincronizacao extra.
                print(f'Step {step + 1}/{args.steps}', flush=True)
        torch.cuda.synchronize()
        elapsed = time.perf_counter() - start
        elapsed_tensor = torch.tensor(elapsed, dtype=torch.float64, device=device)
        dist.all_reduce(elapsed_tensor, op=dist.ReduceOp.MAX)
        seconds = elapsed_tensor.item()
        metadata['peak_allocated_gib'] = round(torch.cuda.max_memory_allocated() / 2**30, 3)
        metadata['peak_reserved_gib'] = round(torch.cuda.max_memory_reserved() / 2**30, 3)
        final_loss, final_acc = evaluate()
        # Verifica TODOS os parametros contra o rank 0, fora da medicao.
        max_difference = torch.zeros((), device=device)
        if world > 1:
            for parameter in raw_model.parameters():
                reference = parameter.detach().clone()
                dist.broadcast(reference, src=0)
                max_difference = torch.maximum(max_difference,
                                              (parameter - reference).abs().max())
            dist.all_reduce(max_difference, op=dist.ReduceOp.MAX)
        workers = [None] * world
        dist.all_gather_object(workers, metadata)
        if not all(torch.isfinite(torch.tensor(v)) for v in [final_loss, final_acc]):
            raise RuntimeError('Treino produziu valores nao finitos.')
        if rank == 0:
            result = {'experiment': 'SHANKS - PyTorch DDP synthetic training',
                      'timestamp_utc': datetime.now(timezone.utc).isoformat(),
                      'precision': 'FP32, TF32 disabled', 'backend': 'NCCL',
                      'yarn_managed': False, 'gpus': world, 'parameters': parameters,
                      'config': vars(args), 'dataset': 'synthetic binary classification',
                      'dataset_samples': size, 'seconds': round(seconds, 4),
                      'samples_processed': args.steps * args.global_batch,
                      'samples_per_second': round(args.steps * args.global_batch / seconds, 2),
                      'average_step_ms': round(seconds * 1000 / args.steps, 2),
                      'initial_probe_loss': initial_loss, 'final_probe_loss': final_loss,
                      'initial_probe_accuracy': initial_acc, 'final_probe_accuracy': final_acc,
                      'probe_note': 'Same training batch; not held-out validation accuracy',
                      'max_parameter_difference_between_ranks': max_difference.item(),
                      'workers': workers}
            output = Path(args.output)
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
            print('\nRESULTADO\n' + json.dumps(result, indent=2, ensure_ascii=False), flush=True)
            print(f'Arquivo salvo no rank 0: {output.resolve()}', flush=True)
    finally:
        dist.destroy_process_group()


if __name__ == '__main__':
    main()
