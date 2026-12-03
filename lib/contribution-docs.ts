import type {DocBlock,DocPage} from "./documentation";
import examples from "./doc-examples.json";

const p=(text:string):DocBlock=>({kind:"text",text});
const note=(title:string,text:string):DocBlock=>({kind:"callout",title,text});

export const contributionPages:DocPage[]=[
  {slug:"contribuir",navTitle:"Como contribuir",title:"Seu conhecimento também constrói.",group:"CONTRIBUA COM O PROJETO",summary:"Uma explicação mais clara, um teste reproduzível ou uma melhoria no código: escolha um ponto de partida e transforme sua experiência em contribuição.",time:"10 min",tag:"GUIA DE CONTRIBUIÇÃO",sections:[
    {id:"formas-de-contribuir",title:"Escolha uma forma de ajudar",blocks:[
      p("Comece pela área em que você consegue observar um problema e explicar uma melhoria. Documentar uma configuração ou reproduzir uma falha pode ser tão útil quanto implementar uma funcionalidade."),
      {kind:"table",headers:["Área","Como contribuir","Um primeiro passo"],rows:[
        ["Documentação","Corrigir instruções, explicar campos e melhorar tutoriais.","Reproduza um exemplo do config.yml e registre uma dúvida que o guia deixou em aberto."],
        ["Relatos de falha","Descrever o ambiente, os passos e o comportamento observado.","Reduza um erro a uma configuração e a uma sequência de ações pequenas."],
        ["Testes e compatibilidade","Verificar versões, arquiteturas e cenários de integração.","Repita um exemplo em ARM64 ou AMD64 e registre os resultados."],
        ["Código e automação","Evoluir configuração, operações remotas, interface ou diagnóstico.","Localize a função responsável pelo comportamento e proponha uma mudança com escopo definido."],
        ["Exemplos e experimentos","Criar notebooks, dados de teste e comparações reproduzíveis.","Documente um job Spark ou treino PyTorch com requisitos e resultado esperado."],
      ]},
      note("Orientação para começar","Este guia sugere um fluxo de contribuição. No repositório da versão que você utiliza, confira o README, a licença, um eventual CONTRIBUTING e o canal adotado para receber propostas e mudanças."),
    ]},
    {id:"entender-a-mudanca",title:"Entenda o caminho que quer alterar",blocks:[
      p("Leia a visão geral e acompanhe um experimento pequeno antes de mudar sua execução. No código do SHANKS, procure o ponto que lê a configuração, o tratamento das entradas e as operações que chegam aos hosts."),
      {kind:"table",headers:["Se a mudança envolve…","Investigue…"],rows:[
        ["Um campo do YAML","Leitura e validação da configuração, valores utilizados e mensagens ao usuário."],
        ["Preparação de um worker","Acesso SSH, seleção de ambiente por arquitetura e configuração dos serviços."],
        ["CLI ou interface de terminal","Comando ou ação que inicia a operação, estado exibido, erros e cancelamento."],
        ["HDFS, YARN ou Spark","Configuração produzida, recursos solicitados, serviços e logs do experimento."],
        ["Treinamento de IA","Launcher, código PyTorch, divisão dos dados/modelo e comunicação entre processos."],
      ]},
      {kind:"links",items:[{title:"Revise a arquitetura do laboratório",description:"Responsabilidades do SHANKS, dos serviços e das aplicações.",href:"/docs"},{title:"Siga a trilha de estudos",description:"Aprenda os fundamentos necessários para cada área.",href:"/docs/trilha-de-estudos"}]},
    ]},
    {id:"fluxo-de-contribuicao",title:"Da ideia a uma mudança revisável",blocks:[
      {kind:"steps",items:[
        {title:"Descreva o problema",text:"Explique o cenário, o comportamento atual e o resultado desejado. Consulte relatos existentes no canal do projeto para evitar trabalho duplicado."},
        {title:"Combine o escopo",text:"Para uma funcionalidade maior, apresente a proposta antes de implementar. Defina um caso de uso e o que será possível verificar ao final."},
        {title:"Prepare seu checkout",text:"Use o repositório correto do SHANKS, siga as instruções locais e crie uma branch para a mudança. Se a colaboração ocorrer por fork, use o fluxo adotado pelo repositório."},
        {title:"Faça uma alteração focada",text:"Implemente o comportamento ou melhore a documentação. Atualize os exemplos afetados e escreva testes que verifiquem o caso relevante."},
        {title:"Valide com um cenário pequeno",text:"Registre os comandos executados, as versões e o resultado. Use dados de teste e um ambiente de laboratório para operações de integração."},
        {title:"Envie para revisão",text:"Abra a proposta de mudança no canal do repositório, como um pull request quando esse for o fluxo adotado. Relacione o problema, a solução e as evidências de validação."},
      ]},
    ]},
    {id:"desenvolvimento-go",title:"Ao contribuir no código Go",blocks:[
      p("No checkout do módulo Go do SHANKS, confira a versão declarada em `go.mod` e as instruções do repositório. Os comandos abaixo são uma base de inspeção; complemente com as verificações próprias da área alterada."),
      {kind:"code",filename:"verificacoes-go.sh",language:"bash",code:`# Execute no checkout do módulo Go do SHANKS.\ngit status\ngit switch -c melhoria/minha-contribuicao\n\ngo version\n\n# Lista arquivos com formatação diferente da esperada.\ngofmt -l .\n\n# Análise e testes do módulo.\ngo vet ./...\ngo test ./...\n\n# Revise o conteúdo e problemas de whitespace.\ngit diff\ngit diff --check`},
      p("Para corrigir a formatação, aplique `gofmt -w` nos arquivos Go que você alterou. Em operações remotas, investigue falhas de conexão, timeout, retorno de erro e cancelamento. Em mudanças no YAML, teste entradas válidas e os casos de erro que a mudança pretende tratar."),
      note("Testes locais e integração","go test ./... verifica os testes existentes no módulo; isso não comprova que um cluster remoto foi configurado corretamente. Mudanças na integração precisam de evidência no cenário afetado, com as máquinas, os serviços e as versões registrados."),
      {kind:"links",items:[{title:"Go · organização de módulos e pacotes",description:"Entenda o código que você vai ler e modificar.",href:"https://go.dev/doc/code"},{title:"Go · escrevendo testes",description:"Conheça o pacote testing e a execução com go test.",href:"https://go.dev/doc/tutorial/add-a-test"}]},
    ]},
    {id:"relatar-problemas",title:"Crie um relato que outra pessoa reproduza",blocks:[
      p("Um bom relato relaciona o ambiente, a sequência de ações e o resultado. Use apenas os trechos de configuração e logs necessários. Remova credenciais, tokens e endereços internos dos materiais compartilhados."),
      {kind:"code",filename:"contribuicao.md",language:"markdown",code:examples["contribuicao.md"],download:"/examples/contribuicao.md"},
    ]},
    {id:"preparar-revisao",title:"Facilite a revisão",blocks:[
      {kind:"list",items:[
        "Explique qual problema a mudança resolve e qual passa a ser o comportamento.",
        "Inclua passos de validação e os resultados observados; diferencie o que foi testado do que ainda depende de outro ambiente.",
        "Se alterar configuração, descreva o efeito nos arquivos existentes e nos exemplos de uso.",
        "Em experimentos, registre modelo, dados, recursos, precisão, batch global e condições de rede necessárias à comparação.",
        "Mantenha o escopo fácil de revisar e responda às dúvidas com evidências do cenário.",
      ]},
      {kind:"links",items:[{title:"Encontre seu próximo assunto de estudo",description:"Uma trilha prática, dos fundamentos ao treinamento distribuído.",href:"/docs/trilha-de-estudos"},{title:"Investigue um problema no laboratório",description:"Sintomas, verificações e métricas para começar um relato.",href:"/docs/operacao"}]},
    ]},
  ]},
  {slug:"trilha-de-estudos",navTitle:"Trilha de estudos",title:"Entenda uma camada por vez.",group:"CONTRIBUA COM O PROJETO",summary:"Um caminho prático para compreender o SHANKS: aprenda os fundamentos, execute um exercício e use o resultado para escolher sua primeira contribuição.",time:"15 min",tag:"TRILHA DE ESTUDOS",sections:[
    {id:"escolha-sua-area",title:"Estude com um objetivo concreto",blocks:[
      p("Use a trilha como um mapa, avançando conforme o tipo de contribuição que você quer fazer. Para melhorar uma explicação, concentre-se em reproduzir o exemplo e tornar o resultado claro. Para alterar uma operação remota, aprofunde Go, Linux e a integração do serviço envolvido."),
      {kind:"table",headers:["Objetivo","Priorize"],rows:[
        ["Melhorar documentação","Configuração YAML, execução de um exemplo e escrita de instruções reproduzíveis."],
        ["Evoluir a ferramenta","Go, Git, Linux, SSH, configuração e os serviços afetados."],
        ["Criar exemplos de dados","Python, HDFS, YARN, DataFrames e execução Spark."],
        ["Ajudar no diagnóstico","Logs, rede, recursos dos hosts, métricas e comportamento das aplicações."],
        ["Experimentar IA distribuída","PyTorch, treinamento em um processo, GPUs e comunicação entre ranks."],
      ]},
    ]},
    {id:"linux-redes-git",title:"01. Linux, redes e Git",blocks:[
      p("Comece pelo ambiente que a automação vai operar: arquivos, permissões, processos, variáveis de ambiente e comandos de shell. Em rede, entenda IP, DNS/hosts, portas, SSH e a diferença entre uma máquina alcançável e um serviço disponível."),
      {kind:"list",items:["Use Git para inspecionar diffs, trabalhar em uma branch e registrar uma alteração com contexto.","Entenda como um comando remoto termina, retorna sua saída e informa uma falha.","Observe latência e conectividade entre nós locais ou ligados por uma rede virtual."]},
      note("Exercício e evidência","Entre por SSH em uma máquina de laboratório, identifique arquitetura, memória, disco e interfaces de rede. Explique quais endereços os outros participantes conseguem alcançar e registre os comandos usados."),
      {kind:"links",items:[{title:"Git · fundamentos de controle de versão",description:"Livro oficial com os conceitos e os fluxos de trabalho.",href:"https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control"},{title:"OpenSSH · manuais",description:"Cliente, configuração e ferramentas de acesso remoto.",href:"https://www.openssh.org/manual.html"}]},
    ]},
    {id:"go-yaml",title:"02. Go e configuração YAML",blocks:[
      p("No Go, estude pacotes e módulos, funções, structs, interfaces e tratamento de erros. Depois avance para contexto e cancelamento, execução de processos, goroutines e sincronização. No YAML, entenda objetos, listas, tipos e indentação."),
      p("Leia os campos do `config.yml` e procure no código como eles são carregados e utilizados. Siga o caminho de um valor, como `yarn_limit`, da configuração até a operação que o consome. A leitura da interface de terminal pode vir junto da ação que você estiver investigando."),
      note("Exercício e evidência","Explique por que namenode é um objeto e datanodes é uma lista. Em um exercício separado, leia um YAML em uma struct Go e escreva um teste para um valor válido e um caso de erro de entrada."),
      {kind:"links",items:[{title:"A Tour of Go",description:"Aprenda a linguagem com pequenos exemplos interativos.",href:"https://go.dev/tour/"},{title:"Referência do config.yml",description:"Conecte os conceitos da linguagem ao inventário do projeto.",href:"/docs/configuracao"},{title:"Go · módulos e pacotes",description:"Entenda a organização e a construção do código.",href:"https://go.dev/doc/code"},{title:"YAML 1.2.2 · especificação",description:"Referência para a estrutura e os tipos do formato.",href:"https://yaml.org/spec/1.2.2/"}]},
    ]},
    {id:"docker-arquiteturas",title:"03. Docker e máquinas heterogêneas",blocks:[
      p("Estude imagens, contêineres, volumes, redes e variáveis de ambiente. Entenda como o ambiente do serviço se relaciona com o host e por que a imagem e suas dependências precisam corresponder à arquitetura da máquina."),
      {kind:"list",items:["Diferencie ARM64 e AMD64 e confira a arquitetura do host e da imagem utilizada.","Localize onde os dados e as configurações persistem quando o contêiner reinicia.","Entenda o efeito da rede utilizada pelo contêiner sobre nomes, endereços e portas."]},
      note("Exercício e evidência","Em um ambiente de teste, execute um serviço em contêiner, consulte os logs e identifique seu volume de dados. Explique o que permanece após um reinício e o que depende da arquitetura escolhida."),
      {kind:"links",items:[{title:"Docker · primeiros passos",description:"Fundamentos e exercícios de imagens, contêineres e aplicações.",href:"https://docs.docker.com/get-started/"}]},
    ]},
    {id:"hdfs-yarn",title:"04. HDFS e YARN",blocks:[
      p("Separe armazenamento e agendamento. No HDFS, compreenda blocos, replicação, metadados, NameNode e DataNodes. No YARN, estude ResourceManager, NodeManagers, contêineres e solicitação de recursos."),
      p("Relacione CPU e memória anunciadas no inventário com o que o YARN mostra. Ao investigar um erro, identifique primeiro se o problema está no acesso aos dados, na disponibilidade de recursos ou na própria aplicação."),
      note("Exercício e evidência","Envie um arquivo de teste ao HDFS, localize seus blocos e consulte os nós do YARN. Explique a diferença entre um DataNode vivo e um NodeManager registrado, usando a saída dos comandos como evidência."),
      {kind:"links",items:[{title:"Hadoop 3.4.0 · configuração de cluster",description:"Papéis dos serviços, configuração e operação do ambiente.",href:"https://hadoop.apache.org/docs/r3.4.0/hadoop-project-dist/hadoop-common/ClusterSetup.html"},{title:"Primeiros passos no SHANKS",description:"Aplique os conceitos às verificações do laboratório.",href:"/docs/primeiros-passos"}]},
    ]},
    {id:"spark-dados",title:"05. Python, Spark e experimentos com dados",blocks:[
      p("Aprenda Python suficiente para criar um exemplo pequeno e ler seus erros. No Spark, entenda driver, executores, partições, transformações, ações e shuffle. Relacione a submissão do job aos recursos alocados pelo YARN."),
      p("Use o Jupyter para investigar o comportamento, mas registre uma sequência que outra pessoa consiga repetir. Uma partição representa uma divisão do trabalho; ela não é uma promessa de execução em uma máquina específica."),
      note("Exercício e evidência","Execute o primeiro_job.py da documentação e confirme a contagem dos grupos. Altere a quantidade de partições em um experimento separado, acompanhe stages e tarefas e registre a configuração e o resultado."),
      {kind:"links",items:[{title:"PySpark 3.5.x · DataFrames",description:"Introdução oficial à criação e transformação de DataFrames.",href:"https://spark.apache.org/docs/3.5.7/api/python/getting_started/quickstart_df.html"},{title:"HDFS e primeiro job Spark",description:"Script para baixar, submissão e resultado esperado.",href:"/docs/dados-e-spark"}]},
    ]},
    {id:"observabilidade",title:"06. Logs, métricas e diagnóstico",blocks:[
      p("Estude a diferença entre logs e séries de métricas, rótulos, intervalo de coleta e visualização. Entenda como os exporters expõem dados, como o Prometheus os coleta e como os dashboards ajudam a investigar um experimento."),
      p("Compare sinais de rede, disco, CPU e memória com o que a aplicação está fazendo. Um gráfico isolado precisa do contexto do experimento para sustentar uma conclusão."),
      note("Exercício e evidência","Escolha um job pequeno, identifique seus logs e acompanhe uma métrica de host e uma de serviço. Escreva um relato ligando o instante da execução ao comportamento observado, com as versões e os nós envolvidos."),
      {kind:"links",items:[{title:"Prometheus · primeiros passos",description:"Coleta, consulta e inspeção inicial de métricas.",href:"https://prometheus.io/docs/introduction/first_steps/"},{title:"Operação e diagnóstico",description:"Use os sintomas para orientar a investigação no SHANKS.",href:"/docs/operacao"}]},
    ]},
    {id:"ia-distribuida",title:"07. PyTorch e IA distribuída",blocks:[
      p("Aprofunde esta etapa quando quiser contribuir com os exemplos de IA. Comece por tensores, autograd, modelo, loss, otimizador e ciclo de treinamento em um processo. Depois avance para memória de GPU e comunicação entre processos."),
      {kind:"list",items:["Em DDP, entenda réplicas, divisão das amostras, ranks, batch global e sincronização dos gradientes.","Em pipeline de modelo, estude etapas, ativações, backward, microbatches e balanceamento da execução.","Diferencie torchrun direto do treinamento iniciado por Spark/TorchDistributor com recursos do YARN."]},
      note("Exercício e evidência","Reproduza um dos exemplos didáticos, começando com --cpu quando apropriado ou com o ambiente GPU preparado. Identifique a estratégia utilizada, onde ficam os pesos e quais evidências confirmam que os processos participaram do treinamento."),
      {kind:"links",items:[{title:"PyTorch · fundamentos",description:"Aprenda o ciclo de treinamento antes de distribuí-lo.",href:"https://docs.pytorch.org/tutorials/beginner/basics/intro.html"},{title:"Estratégias de paralelismo",description:"Compare DDP, pipeline, tensor parallelism e FSDP.",href:"/docs/treinamento-distribuido"}]},
    ]},
    {id:"primeira-contribuicao",title:"Transforme o estudo em uma contribuição",blocks:[
      {kind:"table",headers:["Você conseguiu…","Pode começar por…"],rows:[
        ["Seguir um tutorial e identificar uma dúvida","Propor uma explicação, um pré-requisito ou um resultado esperado mais claro."],
        ["Entender a leitura do YAML","Propor um teste ou uma mensagem de erro para um caso de configuração."],
        ["Reproduzir um problema em um worker","Enviar um relato com ambiente, passos e logs relevantes."],
        ["Comparar um job em duas configurações","Documentar um experimento reproduzível e os limites da comparação."],
        ["Explicar a execução de um treino distribuído","Melhorar um notebook ou guia com requisitos e evidências de funcionamento."],
      ]},
      {kind:"links",items:[{title:"Prepare sua contribuição",description:"Fluxo de trabalho, verificações e modelo de relato para baixar.",href:"/docs/contribuir"}]},
    ]},
  ]},
];
