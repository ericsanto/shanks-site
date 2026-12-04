# SHANKS — site e documentação

Site do laboratório distribuído SHANKS. Inclui documentação do `config.yml`, passo a passo de operação, exemplos de treinamento com duas GPUs, galeria do Grafana e trilha de contribuição. O design e o conteúdo da versão publicada foram mantidos.

Fonte: React, Next.js, TypeScript, Tailwind CSS e Lucide. O build gera HTML/CSS/JavaScript estáticos; a imagem final os serve com Nginx. Na VPS, Caddy e Nginx central formam a infraestrutura compartilhada de entrada.

## CI/CD → Docker Hub → VPS Hostinger

O workflow `.github/workflows/docker.yml` executa:

1. **Em cada PR para `main`:** compila o site dentro do Docker, verifica os tipos durante o build e executa testes HTTP na imagem: Nginx, healthcheck, home, documentação, download do YAML, imagem do Grafana e resposta 404.
2. **Após um push/merge em `main`:** repete a CI e, somente depois do sucesso, publica `eric096/shanks` no Docker Hub.
3. **Depois da publicação:** entra por SSH como `root` na VPS Hostinger, acessa `~/shanks-front` e atualiza os serviços de `docker-compose.yml`.
4. **Execução manual em `main`:** permite reconstruir, publicar e fazer o deploy pela aba Actions.

Tags publicadas:

- `eric096/shanks:latest`: versão mais recente aprovada da `main`.
- `eric096/shanks:sha-<commit-completo>`: versão identificada pelo commit, para rastrear uma publicação ou voltar a ela.

A publicação gera uma imagem para Linux AMD64 e ARM64. A compilação do site é feita na arquitetura do runner, pois os arquivos estáticos são independentes da arquitetura do Nginx final. Os PRs executam testes sem usar os tokens Docker Hub ou SSH; publicação e deploy são exclusivos da `main`. As Actions estão fixadas pelos SHAs dos respectivos fornecedores.

### Configuração necessária no GitHub

No repositório **Settings → Secrets and variables → Actions → Secrets**, crie:

| Secret | Valor |
| --- | --- |
| `DOCKERHUB_TOKEN` | Token de acesso do usuário `eric096`, com permissão de escrita para o repositório Docker Hub `eric096/shanks`. |
| `VPS_HOST` | IP ou hostname da VPS Hostinger, sem `root@` e sem porta. |
| `VPS_SSH_KEY` | Chave privada SSH sem passphrase, correspondente a uma chave pública já autorizada para `root` na VPS. |
| `VPS_KNOWN_HOSTS` | Entrada do `known_hosts` com a chave pública verificada do servidor SSH. |

Não coloque o token no código, nos arquivos `.env` ou em comentários do GitHub. O usuário Docker Hub e o nome da imagem já estão definidos no workflow.

Opcionalmente, em **Variables**, crie `PUBLIC_SITE_URL` com a URL definitiva do site, por exemplo `https://shanks.com.br`. Ela é incorporada aos metadados na próxima compilação; não é uma credencial.

Os secrets são usados somente para publicar e fazer deploy, e não para validar um PR. Se algum estiver ausente, a etapa correspondente falhará com uma mensagem indicando o nome faltante.

Opcionalmente, crie a variável `VPS_SSH_PORT` se a porta SSH for diferente de `22`. O usuário é `root`; o caminho é relativo à pasta inicial desse usuário: `~/shanks-front/docker-compose.yml` (normalmente `/root/shanks-front/docker-compose.yml`). O script exige que esse arquivo já exista. Docker Engine e o plugin Docker Compose precisam estar instalados na VPS, e a porta SSH deve estar acessível ao runner.

Use uma chave SSH dedicada para essa automação e autorize sua chave pública para `root`. Cadastre a chave privada apenas em `VPS_SSH_KEY`. A autenticação é não interativa, por chave; o workflow não solicita senha durante a execução.

Para preparar `VPS_KNOWN_HOSTS`, obtenha a chave pública do servidor em uma máquina de confiança, por exemplo:

```bash
ssh-keyscan -t ed25519 -p 22 -H IP_DA_VPS > vps_known_hosts
ssh-keygen -lf vps_known_hosts
```

Confira o fingerprint pelo console da VPS na Hostinger, por exemplo:

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Depois de confirmar que os fingerprints coincidem, copie o conteúdo de `vps_known_hosts` para o secret. Ajuste a porta e o tipo de chave se sua instalação usar outros valores. A CI exige a chave conhecida e mantém `StrictHostKeyChecking=yes`.

Os dados de SSH da VPS ficam no painel da Hostinger: [acesso SSH ao VPS](https://www.hostinger.com/support/5723772-how-to-connect-to-your-vps-via-ssh-at-hostinger/).

Após configurar os secrets, faça o merge do PR ou execute o workflow manualmente em `main`.

Referências oficiais: [Docker com GitHub Actions](https://docs.docker.com/build/ci/github-actions/), [tags e labels](https://docs.docker.com/build/ci/github-actions/manage-tags-labels/).

## VPS: apenas um compose.yaml

Na VPS, crie `~/shanks-front/docker-compose.yml` com o conteúdo abaixo. Essa é a pasta usada pelo deploy via SSH. Para a aplicacao, a VPS precisa de Docker Engine, Docker Compose e desse arquivo. A infraestrutura compartilhada Caddy + Nginx central e configurada uma vez, conforme [deploy/proxy/README.md](deploy/proxy/README.md).

```yaml
name: shanks-site
services:
  site:
    image: ${SHANKS_IMAGE:-eric096/shanks:latest}
    pull_policy: always
    restart: unless-stopped
    expose:
      - "80"
    networks:
      proxy:
        aliases:
          - shanks-site
    healthcheck:
      test: ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 5s

networks:
  proxy:
    external: true
    name: ${PROXY_NETWORK:-proxy}
```

Esse Compose é independente do repositório: a imagem contém o site e seu servidor de arquivos Nginx. A aplicacao usa somente a rede Docker externa `proxy`, com o alias `shanks-site`, sem publicar portas no host. Com a rede `proxy` ja preparada, todas as variáveis no exemplo têm valores padrão; o Compose da aplicacao funciona sem `.env`, código-fonte ou outros arquivos da aplicacao.

Depois de preparar o [proxy central](deploy/proxy/README.md), iniciar manualmente a aplicacao exige apenas a primeira publicacao da imagem:

```bash
cd ~/shanks-front
docker compose -f docker-compose.yml up -d
```

Com o proxy central e o DNS configurados, o site fica em `https://shanks.com.br`. Se sua instalação do Docker exigir privilégios, use `sudo`. A tag `eric096/shanks:latest` precisa ter sido publicada antes da primeira inicialização.

### Atualizar após uma publicação

A etapa `deploy` aguarda a conclusão da publicação no Docker Hub e executa via SSH:

```bash
cd ~/shanks-front
docker compose -f docker-compose.yml pull
docker compose -f docker-compose.yml up -d
docker compose -f docker-compose.yml ps
```

Esses são os mesmos comandos `docker compose pull` e `docker compose up -d`, selecionando explicitamente o arquivo que você informou. A VPS continua sem precisar clonar o repositório. Se o pull falhar, a recriação não é executada e o job falha.

O primeiro comando baixa a imagem nova; o segundo recria o contêiner quando a imagem mudou. **`docker restart` sozinho reinicia o contêiner existente com a mesma imagem.**

Para acompanhar:

```bash
docker compose -f docker-compose.yml ps
docker compose -f docker-compose.yml logs --tail=100 site
docker compose -f docker-compose.yml exec -T site wget -q -O - http://127.0.0.1/healthz
```

Para mudar a imagem, edite `image:` no `docker-compose.yml` ou use a variavel opcional `SHANKS_IMAGE`. `PROXY_NETWORK` permite selecionar outra rede externa, que deve ser a mesma do proxy central. Nenhum arquivo `.env` é obrigatório. As portas publicas sao definidas no Compose do proxy central.

Para rollback, use em `image:` uma tag `eric096/shanks:sha-<commit>` já publicada e execute os comandos de atualização. Se a imagem estiver privada no Docker Hub, a VPS precisa estar autenticada com uma conta autorizada a baixá-la.

O fluxo completo é: CI → publicação no Docker Hub → SSH na VPS → pull → recriação dos contêineres. O workflow não copia código-fonte nem modifica o arquivo Compose da VPS.

## Desenvolvimento e build local

Requisitos: Node.js 24 LTS (ou 22.13+) e npm.

```bash
npm ci
npm run dev
```

Abra `http://localhost:3000`. Para compilar e verificar:

```bash
npm run build
npm run check
```

O build gera `out/` e copia o resultado para `site/`. Essas pastas não são versionadas: a CI as gera a partir do código.

Para testar a mesma imagem usada na CI, em uma máquina com Docker:

```bash
docker build -t shanks-site:ci .
bash scripts/smoke-image.sh shanks-site:ci
```

A configuração `compose.build.yaml` continua disponível para desenvolvimento local com build pelo Docker:

```bash
docker compose -f compose.build.yaml up -d --build
```

Use essa configuração alternativa separadamente do `compose.yaml`, que consome a imagem publicada.

## Onde editar

| Caminho | Conteúdo |
| --- | --- |
| `app/page.tsx` | Página principal |
| `app/globals.css` e `app/docs/docs.css` | Design e tipografia |
| `lib/documentation.ts` | Guias e organização da documentação |
| `lib/getting-started.ts` | Passo a passo de uso do cluster |
| `lib/two-gpu-experiment.ts` | Experimento com duas GPUs |
| `lib/contribution-docs.ts` | Contribuição e estudos |
| `components/shanks/` | Navegação, configurador e galeria |
| `public/examples/` | Exemplos para baixar |
| `public/images/grafana/` | Capturas dos painéis |
| `deploy/nginx.conf` | Servidor HTTP interno da imagem |
| `deploy/proxy/` | Caddy HTTPS e Nginx central compartilhados na VPS |
| `.github/workflows/docker.yml` | Validação, publicação Docker Hub e deploy SSH |
| `scripts/deploy-vps.sh` | Acesso SSH e atualização do Compose na VPS |

O prebuild sincroniza `public/examples/` com o conteúdo mostrado nos guias. Novas páginas em `docPages` são incluídas na exportação por `generateStaticParams`. O site é servido na raiz do domínio/subdomínio.

## Caddy e Nginx central

| Componente | Papel |
| --- | --- |
| Caddy da VPS | Certificados e HTTPS nas portas publicas 80/443. |
| Nginx central da VPS | Roteamento por dominio, upstreams/balanceamento e regras como rate limit. |
| Nginx na imagem SHANKS | Servidor HTTP dos arquivos estaticos do site, acessivel pela rede Docker. |

O Caddy encaminha ao Nginx central; ele seleciona o container de destino. O upstream usa DNS dinamico para acompanhar a recriacao do site durante o deploy. O exemplo de rate limit pode ser ativado depois de voce escolher a politica. Veja os arquivos e as instrucoes em [deploy/proxy/README.md](deploy/proxy/README.md).

Essa infraestrutura central fica separada de `~/shanks-front`, portanto pode atender outras aplicacoes da VPS. O job de deploy do SHANKS continua atualizando somente o Compose da aplicacao.

Este repositório hospeda a documentação do SHANKS. Iniciar a imagem do site não instala nem inicia o cluster Hadoop/Spark descrito nos exemplos.
