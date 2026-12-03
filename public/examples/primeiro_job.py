"""Execute com spark-submit --master yarn primeiro_job.py."""
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("SHANKS-primeiro-job").getOrCreate()
try:
    dados = spark.range(0, 1_000_000, numPartitions=8)
    resultado = dados.withColumn("grupo", F.col("id") % 10)
    resultado.groupBy("grupo").count().orderBy("grupo").show()
    print("Aplicacao:", spark.sparkContext.applicationId)
    print("Particoes:", dados.rdd.getNumPartitions())
finally:
    spark.stop()
