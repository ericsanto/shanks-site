"""Exemplo didatico DDP. Referencia: PyTorch 2.9.

GPU local: torchrun --standalone --nproc-per-node=2 train_ddp.py
CPU local: torchrun --standalone --nproc-per-node=2 train_ddp.py --cpu
O exemplo usa dados sinteticos; nao mede desempenho de um caso real.
"""
import argparse
import os
from datetime import timedelta
from pathlib import Path

import torch
import torch.distributed as dist
from torch import nn
from torch.nn.parallel import DistributedDataParallel as DDP
from torch.utils.data import DataLoader, DistributedSampler, TensorDataset


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--output", default="ddp_model.pt")
    parser.add_argument("--cpu", action="store_true")
    args = parser.parse_args(argv)
    if min(args.epochs, args.batch_size) < 1:
        parser.error("epochs e batch-size devem ser positivos")
    if "RANK" not in os.environ:
        parser.error("Execute com torchrun ou TorchDistributor")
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
        rank, world = dist.get_rank(), dist.get_world_size()
        torch.manual_seed(42)
        generator = torch.Generator().manual_seed(123)
        x = torch.randn(4096, 32, generator=generator)
        y = (x[:, :4].sum(dim=1) > 0).long()
        dataset = TensorDataset(x, y)
        sampler = DistributedSampler(dataset, shuffle=True, seed=42)
        loader = DataLoader(dataset, batch_size=args.batch_size,
                            sampler=sampler, num_workers=0, drop_last=True)
        if not len(loader):
            raise ValueError("Reduza batch-size: nao ha um lote completo por rank")
        model = nn.Sequential(nn.Linear(32, 64), nn.ReLU(),
                              nn.Linear(64, 2)).to(device)
        model = DDP(model, device_ids=None if args.cpu else [local_rank])
        optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
        criterion = nn.CrossEntropyLoss()
        for epoch in range(args.epochs):
            sampler.set_epoch(epoch)
            totals = torch.zeros(2, device=device)
            for features, labels in loader:
                features, labels = features.to(device), labels.to(device)
                optimizer.zero_grad(set_to_none=True)
                loss = criterion(model(features), labels)
                loss.backward()  # DDP sincroniza os gradientes.
                optimizer.step()
                totals[0] += loss.detach() * labels.numel()
                totals[1] += labels.numel()
            dist.all_reduce(totals)
            if rank == 0:
                print(f"epoch={epoch + 1} loss={(totals[0] / totals[1]).item():.4f} "
                      f"global_batch={args.batch_size * world}", flush=True)
        if rank == 0:
            output = Path(args.output)
            output.parent.mkdir(parents=True, exist_ok=True)
            torch.save(model.module.state_dict(), output)
            print(f"Pesos salvos: {output}", flush=True)
    finally:
        dist.destroy_process_group()


if __name__ == "__main__":
    main()
