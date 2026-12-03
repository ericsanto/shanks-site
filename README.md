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

## Consumir a imagem na VPS

A CI/CD termina ao publicar a imagem no Docker Hub. Ela não recebe acesso SSH nem executa comandos na VPS. O `compose.yaml` está preparado para consumir a imagem pronta, sem compilar o código na VPS.

Na primeira instalação, em uma máquina com Docker Engine e Docker Compose:

```bash
git clone https://github.com/ericsanto/shanks-site.git
cd shanks-site
cp .env.example .env
docker compose up -d
```

Se o Docker da sua instalação exigir privilégios, use `sudo` nos comandos Docker. O site fica em `http://IP_DA_VPS:8080`; você pode alterar a porta e o endereço de escuta no `.env`. A tag `latest` precisa ter sido publicada antes da primeira instalação.

### Atualizar após uma publicação

O processo que você já usa na VPS deverá executar, na pasta do Compose:

```bash
docker compose pull site
docker compose up -d --no-deps site
```

O primeiro comando baixa a imagem nova; o segundo recria o contêiner quando a imagem mudou. **`docker restart` sozinho reinicia o contêiner existente com a mesma imagem.** Esses comandos também podem ser usados pela sua automação de atualização na VPS.

Para acompanhar:

```bash
docker compose ps
docker compose logs --tail=100 site
curl -f http://127.0.0.1:8080/healthz
```

Se a imagem estiver privada no Docker Hub, a VPS precisa estar autenticada com uma conta autorizada a baixá-la. Para rollback, altere `SHANKS_IMAGE` no `.env` para uma tag `eric096/shanks:sha-<commit>` já publicada e execute novamente os dois comandos de atualização.

O Compose usa a imagem configurada em `SHANKS_IMAGE` e tem `restart: unless-stopped` para recuperação de reinicializações. Isso não substitui o download/recriação necessário para atualizar a versão.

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

Para domínio e HTTPS, configure o proxy reverso já usado na VPS para `127.0.0.1:8080`, ajustando `SHANKS_BIND_IP=127.0.0.1` quando o proxy estiver no mesmo host. Há um exemplo em `deploy/Caddyfile.example`.

Este repositório hospeda a documentação do SHANKS. Iniciar a imagem do site não instala nem inicia o cluster Hadoop/Spark descrito nos exemplos.
