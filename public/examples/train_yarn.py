"""Launcher didatico para train_ddp.py via Spark/YARN.

Mantenha train_ddp.py junto deste arquivo no host do driver.
Requer GPUs reconhecidas pelo YARN e pelo Spark, com PyTorch nos executores.
Retorna ao driver apenas os pequenos pesos deste modelo sintetico.
"""
from pathlib import Path


def run_worker(source):
    import os
    import tempfile
    from pathlib import Path

    with tempfile.TemporaryDirectory(prefix="shanks-ddp-") as folder:
        output = Path(folder) / "ddp_model.pt"
        namespace = {"__name__": "shanks_training"}
        exec(compile(source, "train_ddp.py", "exec"), namespace)
        namespace["main"](["--epochs", "3", "--batch-size", "32",
                           "--output", str(output)])
        if int(os.environ["RANK"]) == 0:
            return output.read_bytes()
        return None


if __name__ == "__main__":
    from pyspark.sql import SparkSession
    from pyspark.ml.torch.distributor import TorchDistributor

    source = Path(__file__).with_name("train_ddp.py").read_text()
    spark = SparkSession.builder.appName("SHANKS-DDP-YARN").getOrCreate()
    try:
        if spark.sparkContext.master != "yarn":
            raise RuntimeError("Execute com spark-submit --master yarn")
        conf = spark.sparkContext.getConf()
        if conf.get("spark.submit.deployMode", "client") != "client":
            raise RuntimeError("Este launcher requer --deploy-mode client")
        for key in ("spark.executor.resource.gpu.amount",
                    "spark.task.resource.gpu.amount"):
            if conf.get(key, "0") != "1":
                raise RuntimeError(f"Configure {key}=1")
        if conf.get("spark.dynamicAllocation.enabled", "false").lower() != "false":
            raise RuntimeError("Desative dynamicAllocation neste exemplo")
        if int(conf.get("spark.executor.instances", "0")) < 2:
            raise RuntimeError("Este exemplo requer pelo menos 2 executores")
        weights = TorchDistributor(num_processes=2, local_mode=False,
                                   use_gpu=True).run(run_worker, source)
        if not isinstance(weights, bytes) or not weights:
            raise RuntimeError("Rank 0 nao retornou os pesos")
        Path("ddp_model.pt").write_bytes(weights)
        print("Pesos recebidos e salvos no host do driver: ddp_model.pt")
    finally:
        spark.stop()
