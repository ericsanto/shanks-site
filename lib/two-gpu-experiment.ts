import type {DocPage} from "./documentation";

export const twoGpuExperimentPage: DocPage = {
  "slug": "experimento-duas-gpus",
  "navTitle": "Teste com duas GPUs",
  "title": "Um treino simples. Duas GPUs.",
  "group": "TREINE IA",
  "summary": "Reproduza o experimento sintético do SHANKS: um modelo pequeno, duas réplicas com DDP e uma comparação com a execução em uma GPU.",
  "time": "15 min",
  "tag": "EXPERIMENTO · 2 GPUS",
  "sections": [
    {
      "id": "o-teste",
      "title": "O que vamos treinar",
      "blocks": [
        {
          "kind": "text",
          "text": "O teste usa uma rede totalmente conectada para classificar dados sintéticos em duas classes. Cada GPU mantém uma réplica completa do modelo e processa metade do lote global; o DDP sincroniza os gradientes a cada passo."
        },
        {
          "kind": "table",
          "headers": [
            "Configuração",
            "Valor do experimento"
          ],
          "rows": [
            [
              "Modelo",
              "128 entradas → 4 camadas ocultas de largura 512 → 2 saídas; ReLU."
            ],
            [
              "Parâmetros",
              "855.042"
            ],
            [
              "Treinamento",
              "200 passos medidos + 10 passos de aquecimento"
            ],
            [
              "Lote global",
              "1.024 amostras; 512 por rank com duas GPUs"
            ],
            [
              "Otimizador e perda",
              "Adam, learning rate 0,001 e CrossEntropyLoss"
            ],
            [
              "Precisão e seed",
              "FP32, TF32 desativado; seed 42"
            ],
            [
              "Dados",
              "Sintéticos e determinísticos, em memória; sem leitura do HDFS."
            ]
          ]
        },
        {
          "kind": "callout",
          "title": "O objetivo do teste",
          "text": "Verificar treinamento, divisão do lote e sincronização entre duas GPUs. O modelo cabe em cada participante. A acurácia medida usa um lote do próprio treino e não representa validação em dados independentes."
        }
      ]
    },
    {
      "id": "resultados",
      "title": "Resultados registrados no SHANKS",
      "blocks": [
        {
          "kind": "text",
          "text": "Na execução registrada em 17 de outubro de 2026, o ambiente usava PyTorch 2.9.1+cu126 e CUDA 12.6. O cenário distribuído reuniu uma RTX 2060 e uma RTX 3050 em hosts diferentes; a referência usou somente a RTX 3050."
        },
        {
          "kind": "table",
          "headers": [
            "Cenário",
            "Tempo registrado",
            "Amostras por segundo",
            "Lote por GPU"
          ],
          "rows": [
            [
              "1 GPU · RTX 3050",
              "0,5955 s",
              "343.890,78",
              "1.024"
            ],
            [
              "2 GPUs · RTX 2060 + RTX 3050",
              "128,8767 s",
              "1.589,12",
              "512"
            ]
          ]
        },
        {
          "kind": "text",
          "text": "No cenário com duas GPUs, a loss do lote de acompanhamento passou de 0,692806 para 0,000452. A diferença máxima registrada entre os parâmetros dos ranks foi 0,0."
        },
        {
          "kind": "callout",
          "title": "Duas GPUs não garantem menor tempo",
          "text": "Neste registro, a execução distribuída levou mais tempo. Investigue comunicação, sincronização e diferenças de hardware ao repetir o teste. Uma execução isolada não identifica a causa nem estabelece um benchmark geral. Mantenha a configuração, repita os cenários e compare as medianas."
        },
        {
          "kind": "text",
          "text": "Estes são resultados históricos informados no experimento do SHANKS. Os arquivos abaixo permitem repetir a configuração; cada nova execução deve gerar e registrar seus próprios tempos."
        }
      ]
    },
    {
      "id": "preparar",
      "title": "Prepare as duas máquinas",
      "blocks": [
        {
          "kind": "list",
          "items": [
            "Disponibilize uma GPU NVIDIA em cada um de dois hosts Linux, com driver e ambiente PyTorch CUDA/NCCL compatíveis. Use o mesmo código e a mesma versão das dependências nos participantes.",
            "No Jupyter, driver e executores precisam de versões de Python compatíveis entre si, além de PyTorch e NumPy nos ambientes em que o código executa.",
            "Confira a comunicação entre os hosts e a interface de rede utilizada pelo NCCL. O rendezvous e a comunicação entre ranks exigem conectividade; o caminho por Spark também precisa alcançar o driver.",
            "Para o notebook, o YARN precisa anunciar as GPUs e o Spark precisa descobri-las no ambiente dos executores. O arquivo solicita dois executores, cada um com uma GPU, 2 vcores e 3 GiB de memória de contêiner."
          ]
        },
        {
          "kind": "code",
          "filename": "verificar-gpu.sh",
          "language": "bash",
          "code": "nvidia-smi\npython -c \"import torch; print(torch.__version__, torch.version.cuda); print(torch.cuda.is_available(), torch.distributed.is_nccl_available())\"\nip -br addr"
        },
        {
          "kind": "links",
          "items": [
            {
              "title": "Confira a integração Spark/YARN",
              "description": "Recursos GPU, descoberta de dispositivos e dependências dos executores.",
              "href": "/docs/spark-yarn"
            }
          ]
        }
      ]
    },
    {
      "id": "jupyter",
      "title": "Execute pelo Jupyter e Spark/YARN",
      "blocks": [
        {
          "kind": "links",
          "items": [
            {
              "title": "Baixar o notebook completo",
              "description": "Preparação do Spark, verificação dos hosts, função de treino, execução e comparação.",
              "href": "/examples/SHANKS_duas_GPUs_Jupyter.ipynb"
            }
          ]
        },
        {
          "kind": "steps",
          "items": [
            {
              "title": "Abra uma sessão dedicada",
              "text": "Baixe o notebook e execute as células em ordem. Ele encerra a sessão Spark atual para criar outra com recursos GPU; conclua os outros trabalhos dessa sessão antes de começar."
            },
            {
              "title": "Ajuste o Python e a rede",
              "text": "Defina EXECUTOR_PYTHON para o ambiente instalado nos executores e ajuste o prefixo de NCCL_SOCKET_IFNAME à rede usada no seu cluster."
            },
            {
              "title": "Valide os dois executores",
              "text": "A célula de verificação retorna os hosts, os nomes das GPUs e o estado do CUDA. Confira que há dois hosts distintos antes de iniciar o treino."
            },
            {
              "title": "Inicie o DDP",
              "text": "Depois de definir treinar_gpu, execute a célula abaixo. O Spark inicia os processos e o rank 0 devolve o resultado para o notebook."
            }
          ]
        },
        {
          "kind": "code",
          "filename": "executar-no-notebook.py",
          "language": "python",
          "code": "# Execute primeiro a preparação e a definição de treinar_gpu no notebook.\nimport json\nfrom pyspark.ml.torch.distributor import TorchDistributor\n\nconfig_treino = dict(\n    steps=200, global_batch=1024,\n    width=512, depth=4, warmup=10, seed=42,\n)\nresultado_duas = TorchDistributor(\n    num_processes=2, local_mode=False, use_gpu=True\n).run(treinar_gpu, **config_treino)\n\nprint(json.dumps(resultado_duas, indent=2, ensure_ascii=False))\nassert resultado_duas[\"gpus\"] == 2\nassert len({w[\"host\"] for w in resultado_duas[\"workers\"]}) == 2\nassert resultado_duas[\"max_parameter_difference_between_ranks\"] < 1e-6"
        },
        {
          "kind": "callout",
          "title": "Esta célula faz parte do notebook",
          "text": "treinar_gpu é definido nas células anteriores do arquivo completo. O trecho acima, sozinho, não configura o cluster nem define o modelo."
        },
        {
          "kind": "text",
          "text": "O notebook salva shanks_duas_gpus.json no diretório do Jupyter. A comparação opcional usa um processo; confira qual GPU o Spark escolheu para a referência, pois a seleção pode variar. Ao terminar, execute spark.stop() para liberar os recursos da sessão."
        }
      ]
    },
    {
      "id": "terminal",
      "title": "Alternativa pelo terminal com torchrun",
      "blocks": [
        {
          "kind": "text",
          "text": "Para escolher explicitamente os dois hosts, copie o mesmo script para ambos. Este caminho inicia os processos diretamente e não reserva GPUs no YARN."
        },
        {
          "kind": "links",
          "items": [
            {
              "title": "Baixar shanks_gpu_ddp.py",
              "description": "Script completo do teste sintético, com medição, metadados e saída JSON.",
              "href": "/examples/shanks_gpu_ddp.py"
            }
          ]
        },
        {
          "kind": "text",
          "text": "Em cada host, selecione a GPU e as interfaces locais. Substitua os nomes abaixo; o IP 192.0.2.21 dos comandos seguintes é didático e precisa ser trocado pelo endereço real do host GPU 1."
        },
        {
          "kind": "code",
          "filename": "ambiente-em-cada-host.sh",
          "language": "bash",
          "code": "export CUDA_VISIBLE_DEVICES=0\nexport NCCL_SOCKET_IFNAME=nome_da_interface\nexport GLOO_SOCKET_IFNAME=nome_da_interface\nexport OMP_NUM_THREADS=2"
        },
        {
          "kind": "code",
          "filename": "host-gpu-1 · rank 0",
          "language": "bash",
          "code": "# No host GPU 1: substitua 192.0.2.21 pelo IP real dele.\ntorchrun --nnodes=2 --nproc-per-node=1 --node-rank=0 \\\n  --master-addr=192.0.2.21 --master-port=29500 \\\n  shanks_gpu_ddp.py --steps=200 --warmup=10 \\\n  --global-batch=1024 --width=512 --depth=4 --seed=42 \\\n  --output=resultado-2gpus.json"
        },
        {
          "kind": "code",
          "filename": "host-gpu-2 · rank 1",
          "language": "bash",
          "code": "# No host GPU 2: use o MESMO endereço e porta do comando anterior.\ntorchrun --nnodes=2 --nproc-per-node=1 --node-rank=1 \\\n  --master-addr=192.0.2.21 --master-port=29500 \\\n  shanks_gpu_ddp.py --steps=200 --warmup=10 \\\n  --global-batch=1024 --width=512 --depth=4 --seed=42 \\\n  --output=resultado-2gpus.json"
        },
        {
          "kind": "text",
          "text": "Inicie os dois comandos para formar o grupo. No caminho direto, o rank 0 salva resultado-2gpus.json no sistema de arquivos do host GPU 1. Execute a referência separadamente, sem outro treino disputando a mesma GPU."
        },
        {
          "kind": "code",
          "filename": "referencia-uma-gpu.sh",
          "language": "bash",
          "code": "# Execute separadamente, no host escolhido como referência.\ntorchrun --standalone --nnodes=1 --nproc-per-node=1 \\\n  shanks_gpu_ddp.py --steps=200 --warmup=10 \\\n  --global-batch=1024 --width=512 --depth=4 --seed=42 \\\n  --output=resultado-1gpu.json"
        }
      ]
    },
    {
      "id": "validar",
      "title": "Confira o resultado e acompanhe a execução",
      "blocks": [
        {
          "kind": "table",
          "headers": [
            "Campo ou sinal",
            "O que conferir"
          ],
          "rows": [
            [
              "gpus e workers",
              "Duas GPUs e dois hosts distintos no cenário distribuído."
            ],
            [
              "parameters e config",
              "855.042 parâmetros; os mesmos passos, lote global, largura, profundidade, aquecimento e seed."
            ],
            [
              "max_parameter_difference_between_ranks",
              "Valor próximo de zero; o notebook verifica tolerância de 1e-6."
            ],
            [
              "initial_probe_loss e final_probe_loss",
              "Valores finitos; compare a evolução no mesmo lote de acompanhamento."
            ],
            [
              "seconds e samples_per_second",
              "No código disponibilizado, o tempo exclui inicialização e aquecimento e sincroniza CUDA nas fronteiras da medição."
            ]
          ]
        },
        {
          "kind": "text",
          "text": "Acompanhe CPU, RAM e tráfego de rede no Grafana usando o intervalo completo do treino. No caminho Spark/YARN, registre também o ID da aplicação e confira as GPUs alocadas aos executores. A utilização da GPU exige uma fonte de métricas própria; Node Exporter sozinho não a mede."
        },
        {
          "kind": "links",
          "items": [
            {
              "title": "Ver os exemplos do Grafana",
              "description": "Como relacionar os gráficos aos experimentos.",
              "href": "/docs/operacao#grafana"
            },
            {
              "title": "Rever o funcionamento do DDP",
              "description": "Réplicas completas, lote global e sincronização dos gradientes.",
              "href": "/docs/data-parallelism"
            }
          ]
        },
        {
          "kind": "callout",
          "title": "Verificação dos arquivos",
          "text": "O script e as células do notebook foram conferidos quanto à sintaxe. A execução com CUDA, NCCL e YARN depende dos hosts do laboratório; os resultados históricos acima não são uma nova medição desses arquivos."
        }
      ]
    },
    {
      "id": "referencias",
      "title": "Referências",
      "blocks": [
        {
          "kind": "links",
          "items": [
            {
              "title": "PyTorch 2.9 · torchrun",
              "description": "Processos por GPU, ranks e lançamento em múltiplos hosts.",
              "href": "https://docs.pytorch.org/docs/2.9/elastic/run.html"
            },
            {
              "title": "PySpark · TorchDistributor",
              "description": "Execução de funções de treinamento nos executores Spark.",
              "href": "https://spark.apache.org/docs/3.5.8/api/python/reference/api/pyspark.ml.torch.distributor.TorchDistributor.html"
            }
          ]
        }
      ]
    }
  ]
};
