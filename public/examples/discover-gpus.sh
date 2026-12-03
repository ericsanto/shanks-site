#!/usr/bin/env bash
# Instale no mesmo caminho em cada executor GPU.
# O runtime deve expor apenas as GPUs alocadas ao container.
set -euo pipefail
python3 - <<'PY'
import json
import os
import subprocess

visible = os.environ.get("CUDA_VISIBLE_DEVICES")
if visible is not None:
    addresses = [x.strip() for x in visible.split(",") if x.strip() and x.strip() != "-1"]
else:
    result = subprocess.check_output(
        ["nvidia-smi", "--query-gpu=index", "--format=csv,noheader"], text=True
    )
    addresses = [x.strip() for x in result.splitlines() if x.strip()]
print(json.dumps({"name": "gpu", "addresses": addresses}))
PY
