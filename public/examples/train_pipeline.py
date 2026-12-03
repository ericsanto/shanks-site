"""Model parallelism: duas etapas com PyTorch 2.9 PipelineStage.

GPU local: torchrun --standalone --nproc-per-node=2 train_pipeline.py
CPU local: torchrun --standalone --nproc-per-node=2 train_pipeline.py --cpu
Exatamente 2 ranks. Tambem pode usar 2 hosts, com 1 processo em cada host.
Exemplo sintetico; valide a API e o desempenho na sua versao do PyTorch.
"""
import argparse
import os
from datetime import timedelta
from pathlib import Path

import torch
import torch.distributed as dist
from torch import nn
from torch.distributed.pipelining import PipelineStage, ScheduleGPipe


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--steps", type=int, default=20)
    parser.add_argument("--output-dir", default="pipeline_checkpoints")
    parser.add_argument("--cpu", action="store_true")
    args = parser.parse_args()
    if args.steps < 1:
        parser.error("steps deve ser positivo")
    if "RANK" not in os.environ:
        parser.error("Execute com torchrun")
    if int(os.environ["WORLD_SIZE"]) != 2:
        parser.error("Este exemplo precisa de exatamente 2 processos")
    local_rank = int(os.environ["LOCAL_RANK"])
    if not args.cpu and not torch.cuda.is_available():
        parser.error("CUDA indisponivel; configure a GPU ou use --cpu")
    if args.cpu:
        device = torch.device("cpu")
    else:
        torch.cuda.set_device(local_rank)
        device = torch.device("cuda", local_rank)
    dist.init_process_group("gloo" if args.cpu else "nccl",
                            timeout=timedelta(minutes=3))
    try:
        rank = dist.get_rank()
        torch.manual_seed(42)
        batch_size, microbatches = 64, 4
        microbatch_size = batch_size // microbatches
        # Cada rank possui apenas a sua parte do modelo.
        if rank == 0:
            part = nn.Sequential(nn.Linear(32, 64), nn.ReLU()).to(device)
            example_input = torch.randn(microbatch_size, 32, device=device)
        else:
            part = nn.Linear(64, 2).to(device)
            example_input = torch.randn(microbatch_size, 64, device=device)
        stage = PipelineStage(part, rank, 2, device, input_args=example_input)
        schedule = ScheduleGPipe(stage, n_microbatches=microbatches,
                                  loss_fn=nn.CrossEntropyLoss())
        optimizer = torch.optim.Adam(part.parameters(), lr=0.001)
        # Mesmo lote sintetico em ambos os hosts. Entradas no rank 0;
        # rotulos correspondentes no rank 1. Sem dataset externo.
        generator = torch.Generator().manual_seed(123)
        x = torch.randn(batch_size, 32, generator=generator)
        y = (x[:, :4].sum(dim=1) > 0).long()
        x, y = x.to(device), y.to(device)
        for step in range(args.steps):
            optimizer.zero_grad(set_to_none=True)
            if rank == 0:
                schedule.step(x)
            else:
                losses = []
                schedule.step(target=y, losses=losses)
                print(f"step={step + 1} loss={torch.stack(losses).mean().item():.4f}",
                      flush=True)
            # O schedule ja executou o backward entre as etapas.
            optimizer.step()
        output = Path(args.output_dir)
        output.mkdir(parents=True, exist_ok=True)
        torch.save(part.state_dict(), output / f"pipeline_stage_{rank}.pt")
        print(f"Rank {rank}: pesos da etapa salvos em {output}", flush=True)
    finally:
        dist.destroy_process_group()


if __name__ == "__main__":
    main()
