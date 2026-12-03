# SHANKS — site e documentação

Site do laboratório distribuído SHANKS. Inclui documentação do `config.yml`, passo a passo de operação, exemplos de treinamento com duas GPUs, galeria do Grafana e trilha de contribuição. O design e o conteúdo da versão publicada foram mantidos.

Fonte: React, Next.js, TypeScript, Tailwind CSS e Lucide. O build gera HTML/CSS/JavaScript estáticos; a imagem final os serve com Nginx.

## CI/CD → Docker Hub

O workflow `.github/workflows/docker.yml` executa:

1. **Em cada PR para `main`:** compila o site dentro do Docker, verifica os tipos durante o build e executa testes HTTP na imagem: Nginx, healthcheck, home, documentação, download do YAML, imagem do Grafana e resposta 404.
2. **Após um push/merge em `main`:** repete a CI e, somente depois do sucesso, publica `eric096/shanks` no Docker Hub.
3. **Execução manual em `main`:** permite reconstruir e publicar pela aba Actions.

Tags publicadas:

- `eric096/shanks:latest`: versão mais recente aprovada da `main`.
- `eric096/shanks:sha-<commit-completo>`: versão identificada pelo commit, para rastrear uma publicação ou voltar a ela.

A publicação gera uma imagem para Linux AMD64 e ARM64. A compilação do site é feita na arquitetura do runner, pois os arquivos estáticos são independentes da arquitetura do Nginx final. Os PRs executam testes sem usar o token Docker Hub. As Actions estão fixadas pelos SHAs dos respectivos fornecedores.

### Configuração necessária no GitHub

No repositório **Settings → Secrets and variables → Actions → Secrets**, crie:

| Secret | Valor |
| --- | --- |
| `DOCKERHUB_TOKEN` | Token de acesso do usuário `eric096`, com permissão de escrita para o repositório Docker Hub `eric096/shanks`. |

Não coloque o token no código, nos arquivos `.env` ou em comentários do GitHub. O usuário Docker Hub e o nome da imagem já estão definidos no workflow.

Opcionalmente, em **Variables**, crie `PUBLIC_SITE_URL` com a URL definitiva do site, por exemplo `https://shanks.seudominio.com`. Ela é incorporada aos metadados na próxima compilação; não é uma credencial.

O secret é necessário para publicar, e não para validar um PR. Depois de configurar o token, faça o merge do PR ou execute o workflow manualmente em `main`. Se o token ainda não existir, a etapa de publicação falhará com uma mensagem indicando a configuração faltante.

Referências oficiais: [Docker com GitHub Actions](https://docs.docker.com/build/ci/github-actions/), [tags e labels](https://docs.docker.com/build/ci/github-actions/manage-tags-labels/).

## VPS: apenas um compose.yaml

Depois que a CI/CD publicar a imagem no Docker Hub, a VPS precisa somente de Docker Engine, Docker Compose e do arquivo `compose.yaml` abaixo. Salve esse arquivo na pasta usada pela sua automação.

```yaml
name: shanks-site
services:
  site:
    image: ${SHANKS_IMAGE:-eric096/shanks:latest}
    pull_policy: always
    restart: unless-stopped
    ports:
      - "${SHANKS_BIND_IP:-0.0.0.0}:${SHANKS_PORT:-8080}:80"
    healthcheck:
      test: ["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1/healthz"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 5s
```

Esse Compose é independente do repositório: a imagem contém o site e a configuração do Nginx. Todas as variáveis no exemplo têm valores padrão; o arquivo funciona sozinho, sem `.env`, código-fonte ou arquivos de configuração adicionais.

Para iniciar, execute na pasta onde salvou o Compose:

```bash
docker compose up -d
```

O site fica em `http://IP_DA_VPS:8080`. Se sua instalação do Docker exigir privilégios, use `sudo`. A tag `eric096/shanks:latest` precisa ter sido publicada antes da primeira inicialização.

### Atualizar após uma publicação

A automação da VPS executa, na mesma pasta:

```bash
docker compose pull site
docker compose up -d --no-deps site
```

O primeiro comando baixa a imagem nova; o segundo recria o contêiner quando a imagem mudou. **`docker restart` sozinho reinicia o contêiner existente com a mesma imagem.**

Para acompanhar:

```bash
docker compose ps
docker compose logs --tail=100 site
curl -f http://127.0.0.1:8080/healthz
```

Para mudar a imagem ou a porta, edite diretamente o `compose.yaml`. As variáveis `SHANKS_IMAGE`, `SHANKS_PORT` e `SHANKS_BIND_IP` são alternativas opcionais para quem quiser parametrizar a configuração; nenhum arquivo `.env` é obrigatório.

Para rollback, use em `image:` uma tag `eric096/shanks:sha-<commit>` já publicada e execute os comandos de atualização. Se a imagem estiver privada no Docker Hub, a VPS precisa estar autenticada com uma conta autorizada a baixá-la.

A CI/CD termina na publicação da imagem no Docker Hub. A automação da VPS cuida de baixar a versão e recriar o contêiner.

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
| `deploy/nginx.conf` | Servidor HTTP da imagem |
| `.github/workflows/docker.yml` | Validação e publicação Docker Hub |

O prebuild sincroniza `public/examples/` com o conteúdo mostrado nos guias. Novas páginas em `docPages` são incluídas na exportação por `generateStaticParams`. O site é servido na raiz do domínio/subdomínio.

Para domínio e HTTPS, configure o proxy reverso já usado na VPS para `127.0.0.1:8080`. Quando o proxy estiver no mesmo host, publique a porta como `127.0.0.1:8080:80` no próprio Compose. O proxy pode ser o que você já utiliza na VPS.

Este repositório hospeda a documentação do SHANKS. Iniciar a imagem do site não instala nem inicia o cluster Hadoop/Spark descrito nos exemplos.
