import type {DocPage} from "./documentation";

export const gettingStartedPage: DocPage = {
  "slug": "primeiros-passos",
  "navTitle": "Primeiros passos",
  "title": "Do config.yml ao primeiro job.",
  "group": "COMECE AQUI",
  "time": "15 min",
  "tag": "PASSO A PASSO · USO DO CLUSTER",
  "summary": "Prepare o inventário, inicie o cluster com a CLI, acompanhe os serviços e execute um primeiro experimento. Ao terminar, pare os contêineres e saiba como retomar.",
  "sections": [
    {
      "id": "pre-requisitos",
      "title": "1. Prepare o terminal de orquestração",
      "blocks": [
        {
          "kind": "text",
          "text": "Este roteiro começa com o SHANKS já instalado no host usado para orquestrar o laboratório. Tenha acesso autorizado por SSH aos participantes, conectividade entre as máquinas e recursos disponíveis para os serviços."
        },
        {
          "kind": "code",
          "filename": "conferir-shanks.sh",
          "language": "bash",
          "code": "command -v shanks"
        },
        {
          "kind": "table",
          "headers": [
            "Onde executar",
            "Comandos e finalidade"
          ],
          "rows": [
            [
              "Host com SHANKS e config.yml",
              "A CLI inicia, acompanha e para o ambiente: shanks start, shanks health e shanks stop."
            ],
            [
              "Cliente Hadoop/Spark configurado",
              "Os comandos hdfs, yarn e spark-submit usam a configuração do cluster. Esse cliente pode estar no host ou em um contêiner apropriado."
            ],
            [
              "Jupyter do laboratório",
              "O notebook usa o Spark para submeter o processamento ao YARN; os treinamentos usam os ambientes preparados para PyTorch."
            ]
          ]
        },
        {
          "kind": "callout",
          "title": "O arquivo precisa estar acessível",
          "text": "Use uma pasta de trabalho no host de orquestração e salve nela o config.yml. Os caminhos relativos dos próximos comandos são resolvidos a partir dessa pasta."
        }
      ]
    },
    {
      "id": "rede-e-ssh",
      "title": "2. Confira o acesso às máquinas",
      "blocks": [
        {
          "kind": "text",
          "text": "Teste cada participante usando o usuário e o endereço que serão registrados no YAML. Se utilizar ZeroTier, confira os IPs da rede virtual e a comunicação entre os nós."
        },
        {
          "kind": "code",
          "filename": "conferir-worker.sh",
          "language": "bash",
          "code": "# Troque usuário e IP pelos valores reais do participante.\nssh seu_usuario@192.0.2.11 'uname -m; free -h; df -h; ip -br addr'"
        },
        {
          "kind": "text",
          "text": "Confira a arquitetura, a memória e o disco de cada máquina antes de escolher os limites. Garanta que o SHANKS tenha as permissões e o acesso SSH necessários para preparar e operar os serviços."
        },
        {
          "kind": "links",
          "items": [
            {
              "title": "Rever os pré-requisitos do laboratório",
              "description": "Recursos, rede, configurações e responsabilidades dos componentes.",
              "href": "/docs"
            }
          ]
        }
      ]
    },
    {
      "id": "inventario",
      "title": "3. Salve e ajuste o config.yml",
      "blocks": [
        {
          "kind": "text",
          "text": "Use o exemplo como ponto de partida. Substitua usuários, nomes, IPs e limites pelos valores do seu laboratório. As entradas de cluster.datanodes representam os workers; cluster.namenode descreve o nó principal."
        },
        {
          "kind": "config"
        },
        {
          "kind": "code",
          "filename": "conferir-arquivo.sh",
          "language": "bash",
          "code": "ls -l ./config.yml"
        },
        {
          "kind": "text",
          "text": "Se baixar o preset GPU como config-gpu.yml, salve a configuração que deseja utilizar como config.yml ou informe o caminho correspondente na opção --config."
        },
        {
          "kind": "links",
          "items": [
            {
              "title": "Entender cada campo do YAML",
              "description": "Memória YARN, vcores, hosts e indicação de GPU.",
              "href": "/docs/configuracao"
            }
          ]
        }
      ]
    },
    {
      "id": "iniciar",
      "title": "4. Inicie o cluster",
      "blocks": [
        {
          "kind": "text",
          "text": "No terminal do host de orquestração, execute o comando abaixo, na pasta em que você salvou o inventário."
        },
        {
          "kind": "code",
          "filename": "iniciar-cluster.sh",
          "language": "bash",
          "code": "sudo shanks start --config config.yml"
        },
        {
          "kind": "text",
          "text": "O SHANKS usa o inventário para organizar a preparação e a inicialização dos contêineres. Acompanhe as mensagens no terminal até a conclusão. Downloads e construção de imagens podem tornar a primeira inicialização mais demorada."
        },
        {
          "kind": "callout",
          "title": "Por que usar sudo?",
          "text": "A inicialização pode alterar arquivos protegidos do host, como /etc/hosts, para configurar a resolução de nomes do cluster."
        },
        {
          "kind": "code",
          "filename": "config-em-outra-pasta.sh",
          "language": "bash",
          "code": "# Alternativa: informe o caminho real do arquivo.\nsudo shanks start --config /caminho/do/seu/config.yml"
        },
        {
          "kind": "text",
          "text": "Se a inicialização informar uma falha, registre a mensagem e confira o host envolvido antes de seguir para o processamento."
        }
      ]
    },
    {
      "id": "validar-servicos",
      "title": "5. Confira a saúde e os serviços",
      "blocks": [
        {
          "kind": "text",
          "text": "Abra outro terminal no host de orquestração para acessar a interface de acompanhamento."
        },
        {
          "kind": "code",
          "filename": "acompanhar-cluster.sh",
          "language": "bash",
          "code": "shanks health"
        },
        {
          "kind": "text",
          "text": "A TUI oferece uma visão simples da saúde do cluster. Para conferir o registro dos serviços, execute os comandos a seguir em um cliente Hadoop configurado para o laboratório."
        },
        {
          "kind": "code",
          "filename": "validar-cluster.sh",
          "language": "bash",
          "code": "hdfs dfsadmin -report\nyarn node -list\nyarn application -list"
        },
        {
          "kind": "list",
          "items": [
            "HDFS: confira os DataNodes vivos e a capacidade disponível.",
            "YARN: confira os NodeManagers esperados como RUNNING.",
            "Se não houver jobs em execução, a lista de aplicações pode estar vazia."
          ]
        },
        {
          "kind": "callout",
          "title": "Se as ferramentas estiverem em contêiner",
          "text": "No host correspondente, identifique um contêiner que tenha o cliente Hadoop/Spark da sua instalação e abra um terminal nele. Substitua NOME_DO_CONTAINER pelo nome mostrado na listagem."
        },
        {
          "kind": "code",
          "filename": "abrir-cliente-no-container.sh",
          "language": "bash",
          "code": "# Execute no host em que o contêiner está rodando.\nsudo docker ps --format 'table {{.Names}}\\t{{.Status}}'\n\n# Use um contêiner que contenha as ferramentas do cluster.\nsudo docker exec -it NOME_DO_CONTAINER sh"
        },
        {
          "kind": "table",
          "headers": [
            "Interface",
            "Endereço de referência",
            "Como utilizar"
          ],
          "rows": [
            [
              "Grafana",
              "http://master:3000",
              "Dashboards dos hosts e dos serviços."
            ],
            [
              "YARN ResourceManager",
              "http://master:8088",
              "Aplicações, recursos e contêineres."
            ],
            [
              "HDFS NameNode",
              "http://master:9870",
              "DataNodes, arquivos e capacidade."
            ],
            [
              "Jupyter",
              "http://master:8888",
              "Criação e execução dos notebooks."
            ]
          ]
        },
        {
          "kind": "text",
          "text": "Troque master pelo nome ou endereço do host que publica cada serviço e confira as portas da instalação. O navegador precisa alcançar a rede do laboratório; use as credenciais ou o token exigidos pelo serviço."
        }
      ]
    },
    {
      "id": "primeiro-experimento",
      "title": "6. Execute um primeiro experimento",
      "blocks": [
        {
          "kind": "text",
          "text": "Comece verificando escrita e leitura no HDFS. Execute este trecho no cliente Hadoop configurado."
        },
        {
          "kind": "code",
          "filename": "primeiro-arquivo-hdfs.sh",
          "language": "bash",
          "code": "printf 'shanks pronto para processar\\n' > exemplo.txt\n\nhdfs dfs -mkdir -p /laboratorio/primeiros-passos\nhdfs dfs -put exemplo.txt /laboratorio/primeiros-passos/\nhdfs dfs -ls /laboratorio/primeiros-passos\nhdfs dfs -cat /laboratorio/primeiros-passos/exemplo.txt"
        },
        {
          "kind": "text",
          "text": "A leitura deve devolver shanks pronto para processar. Ao repetir o exemplo, utilize outro nome de arquivo para evitar colisão com uma entrada existente."
        },
        {
          "kind": "text",
          "text": "Em seguida, abra um notebook no Jupyter do laboratório e execute o exemplo abaixo. Ele gera dados sintéticos e testa o processamento pelo Spark/YARN, independentemente do pequeno arquivo enviado ao HDFS."
        },
        {
          "kind": "code",
          "filename": "primeiro-job-no-jupyter.py",
          "language": "python",
          "code": "from pyspark.sql import SparkSession, functions as F\n\nspark = (\n    SparkSession.builder\n    .master(\"yarn\")\n    .appName(\"SHANKS-primeiro-job\")\n    .getOrCreate()\n)\n\nprint(\"Master:\", spark.sparkContext.master)\nprint(\"Aplicação:\", spark.sparkContext.applicationId)\n\ndados = spark.range(0, 1_000_000, numPartitions=8)\nresultado = dados.withColumn(\"grupo\", F.col(\"id\") % 10)\nresultado.groupBy(\"grupo\").count().orderBy(\"grupo\").show()"
        },
        {
          "kind": "text",
          "text": "Confira que o master mostrado é yarn. O resultado esperado contém dez grupos, de 0 a 9, com 100.000 elementos em cada grupo. Se uma sessão Spark anterior estiver configurada para outro modo de execução, prepare uma sessão para YARN antes de continuar."
        },
        {
          "kind": "links",
          "items": [
            {
              "title": "Preferir spark-submit no terminal",
              "description": "Script para baixar, parâmetros de submissão e acompanhamento do job.",
              "href": "/docs/dados-e-spark"
            },
            {
              "title": "Depois, testar duas GPUs",
              "description": "Notebook, comandos e comparação do treinamento com DDP.",
              "href": "/docs/experimento-duas-gpus"
            }
          ]
        }
      ]
    },
    {
      "id": "acompanhar",
      "title": "7. Acompanhe a aplicação",
      "blocks": [
        {
          "kind": "text",
          "text": "Guarde o identificador impresso pelo Spark. Use-o no ResourceManager ou nos comandos do cliente YARN."
        },
        {
          "kind": "code",
          "filename": "acompanhar-aplicacao.sh",
          "language": "bash",
          "code": "yarn application -list\n\n# Troque o identificador pelo ID da sua execução.\nyarn application -status application_XXXXXXXXXXXXX_XXXX\nyarn logs -applicationId application_XXXXXXXXXXXXX_XXXX"
        },
        {
          "kind": "text",
          "text": "No Grafana, selecione o intervalo da execução e compare CPU, memória e tráfego entre os hosts. A TUI facilita a consulta da saúde; os painéis e os logs ajudam a investigar o experimento."
        },
        {
          "kind": "links",
          "items": [
            {
              "title": "Ver exemplos reais do Grafana",
              "description": "Leitura dos painéis de rede, CPU, memória e recursos YARN.",
              "href": "/docs/operacao#grafana"
            },
            {
              "title": "Investigar um problema",
              "description": "Verificações por sintoma e comandos de diagnóstico.",
              "href": "/docs/operacao#diagnostico"
            }
          ]
        }
      ]
    },
    {
      "id": "parar-e-retomar",
      "title": "8. Pare e retome o cluster",
      "blocks": [
        {
          "kind": "text",
          "text": "Depois que as aplicações terminarem, execute no host de orquestração:"
        },
        {
          "kind": "code",
          "filename": "parar-cluster.sh",
          "language": "bash",
          "code": "shanks stop"
        },
        {
          "kind": "text",
          "text": "O comando para os contêineres e mantém os dados armazenados. Preserve o inventário para utilizar novamente o mesmo ambiente."
        },
        {
          "kind": "code",
          "filename": "retomar-cluster.sh",
          "language": "bash",
          "code": "sudo shanks start --config config.yml"
        },
        {
          "kind": "text",
          "text": "Após retomar, confira novamente a TUI e o registro dos nós no HDFS/YARN antes de iniciar outro experimento."
        },
        {
          "kind": "table",
          "headers": [
            "Comando",
            "Uso no fluxo"
          ],
          "rows": [
            [
              "sudo shanks start --config config.yml",
              "Preparar e iniciar o ambiente descrito no inventário."
            ],
            [
              "shanks health",
              "Abrir a TUI de acompanhamento da saúde do cluster."
            ],
            [
              "shanks stop",
              "Parar os contêineres preservando os dados."
            ]
          ]
        }
      ]
    },
    {
      "id": "referencias",
      "title": "Referências e próximos passos",
      "blocks": [
        {
          "kind": "links",
          "items": [
            {
              "title": "Apresentação do SHANKS pelo autor",
              "description": "Descrição pública da CLI, dos comandos e do monitoramento do projeto.",
              "href": "https://br.linkedin.com/in/ericsjesus"
            },
            {
              "title": "Referência do config.yml",
              "description": "Ajuste o inventário conforme os recursos de cada máquina.",
              "href": "/docs/configuracao"
            },
            {
              "title": "Executar dados e treinamento",
              "description": "Conheça as estratégias de paralelismo e os exemplos disponíveis.",
              "href": "/docs/treinamento-distribuido"
            }
          ]
        }
      ]
    }
  ]
};
