# SHANKS — site e documentação

Site do laboratório distribuído SHANKS. Inclui documentação do `config.yml`, passo a passo de operação, exemplos de treinamento com duas GPUs, galeria do Grafana e trilha de contribuição. O design e o conteúdo da versão publicada foram mantidos.

Fonte: React, Next.js, TypeScript, Tailwind CSS e Lucide. A imagem final executa o próprio servidor Next.js em HTTP na porta **9000**, como usuário `node`. Este repositório contém somente o front e sua CI/CD.

## CI/CD → Docker Hub → VPS Hostinger

O workflow `.github/workflows/docker.yml` executa:

1. **Em cada PR para `main`:** compila o site dentro do Docker, verifica os tipos durante o build e executa testes HTTP na imagem: servidor Next.js, healthcheck, home, documentação, download do YAML, imagem do Grafana e resposta 404.
2. **Após um push/merge em `main`:** repete a CI e, somente depois do sucesso, publica `eric096/shanks` no Docker Hub.
3. **Depois da publicação:** entra por SSH como `root` na VPS Hostinger, acessa `~/shanks-front` e atualiza os serviços de `docker-compose.yml`.
4. **Execução manual em `main`:** permite reconstruir, publicar e fazer o deploy pela aba Actions.

Tags publicadas:

- `eric096/shanks:latest`: versão mais recente aprovada da `main`.
- `eric096/shanks:sha-<commit-completo>`: versão identificada pelo commit, para rastrear uma publicação ou voltar a ela.

A publicação gera imagens Node.js para Linux AMD64 e ARM64. O build é feito para cada arquitetura, com emulação ARM64 preparada na etapa de publicação. Os PRs executam testes sem usar os tokens Docker Hub ou SSH; publicação e deploy são exclusivos da `main`. As Actions estão fixadas pelos SHAs dos respectivos fornecedores.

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

## VPS: somente o Compose da aplicação

A configuração do Caddy permanece no outro projeto da VPS. Este front responde em `frontend_shanks_site:9000`, conforme o destino já configurado no seu Caddyfile.

| Integração | Valor |
| --- | --- |
| Rede Docker existente | `caddy` |
| Alias do front | `frontend_shanks_site` |
| Porta HTTP interna | `9000` |
| Healthcheck HTTP | `/healthz/` |
| Imagem | `eric096/shanks:latest` |

O front e o contêiner do Caddy precisam estar conectados à mesma rede `caddy`. A rede é criada e gerenciada pelo projeto de infraestrutura da VPS.

Salve este arquivo em `~/shanks-front/docker-compose.yml`:

```yaml
name: shanks-site
services:
  site:
    image: ${SHANKS_IMAGE:-eric096/shanks:latest}
    pull_policy: always
    restart: unless-stopped
    expose:
      - "9000"
    networks:
      caddy:
        aliases:
          - frontend_shanks_site

networks:
  caddy:
    external: true
    name: caddy
```

A VPS precisa somente desse Compose e da imagem pronta. O código-fonte, o Node.js e os arquivos públicos estão dentro da imagem; nenhum arquivo de configuração adicional precisa ser montado. O alias é estável e não depende do nome gerado para o contêiner. A aplicação não publica portas no host.

Após a primeira publicação da imagem, inicie ou atualize:

```bash
cd ~/shanks-front
docker compose -f docker-compose.yml pull
docker compose -f docker-compose.yml up -d
```

A etapa de deploy executa esses comandos por SSH como `root` depois que a publicação no Docker Hub termina, e mostra `docker compose -f docker-compose.yml ps`. Se a conexão, a pasta, o arquivo Compose ou o pull falhar, o script para e o job falha.

A CI/CD atualiza apenas o Compose da aplicação. A configuração do domínio, dos certificados e da entrada de tráfego continua no projeto separado da VPS.

Para acompanhar:

```bash
docker compose -f docker-compose.yml ps
docker compose -f docker-compose.yml logs --tail=100 site
docker compose -f docker-compose.yml exec -T site node scripts/healthcheck.mjs
```

O healthcheck exige HTTP 200 em `http://127.0.0.1:9000/healthz/` dentro do contêiner. Para rollback, use em `image:` uma tag `eric096/shanks:sha-<commit>` já publicada e execute novamente pull e up. Se a imagem estiver privada no Docker Hub, o usuário da VPS precisa estar autenticado para baixá-la.

`docker restart` sozinho mantém a imagem atual; a atualização usa pull e recriação.

## Idiomas

O português continua nos endereços originais (`/` e `/docs/...`). Inglês e espanhol usam `/en/` e `/es/`, incluindo os 12 guias. O seletor PT / EN / ES mantém a página, os parâmetros da URL e a seção atual; os links internos e a busca continuam no idioma escolhido.

As traduções são locais, sem API externa, e já são renderizadas no HTML. Cada versão tem idioma do documento, título, descrição, URL canônica e referências `hreflang` próprias. Os slugs e as âncoras dos guias permanecem estáveis; comandos, chaves YAML, scripts, notebooks e capturas reais do Grafana mantêm seus conteúdos originais.

Ao editar textos, atualize os catálogos correspondentes em `lib/locales`. As chaves são os textos em português; os valores são as traduções. Preserve os trechos entre crases e os marcadores como `{filename}` e `{count}`. `npm run test:i18n` verifica a cobertura dos guias, a integridade dos comandos, os marcadores e os links. A CI executa essa verificação no build e também consulta as páginas traduzidas dentro da imagem.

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
npm run test:i18n
```

O build usa `output: "standalone"` e gera o servidor mínimo em `.next/standalone`. O Dockerfile copia esse servidor, `.next/static` e `public` para a imagem Node.js de produção. Os arquivos de build não são versionados.

Para testar a mesma imagem usada na CI, em uma máquina com Docker:

```bash
docker build -t shanks-site:ci .
bash scripts/smoke-image.sh shanks-site:ci
```

A configuração `compose.build.yaml` continua disponível para desenvolvimento local com build pelo Docker:

```bash
docker compose -f compose.build.yaml up -d --build
```

Use essa configuração alternativa separadamente do `compose.yaml`, que consome a imagem publicada. Para o build local, a aplicação fica em `http://127.0.0.1:9000`; esse Compose não depende da rede da VPS.

## Onde editar

| Caminho | Conteúdo |
| --- | --- |
| `components/shanks/home.tsx` | Página principal compartilhada entre idiomas |
| `app/(pt)` e `app/[locale]` | Rotas em português e versões em inglês/espanhol |
| `lib/locales/ui.*.json` e `lib/locales/docs.*.json` | Traduções da interface e dos guias |
| `lib/i18n.ts` e `lib/i18n-server.ts` | Idiomas, links, conteúdo traduzido e metadados |
| `app/globals.css` e `app/docs/docs.css` | Design e tipografia |
| `lib/documentation.ts` | Guias e organização da documentação |
| `lib/getting-started.ts` | Passo a passo de uso do cluster |
| `lib/two-gpu-experiment.ts` | Experimento com duas GPUs |
| `lib/contribution-docs.ts` | Contribuição e estudos |
| `components/shanks/` | Navegação, configurador e galeria |
| `public/examples/` | Exemplos para baixar |
| `public/images/grafana/` | Capturas dos painéis |
| `app/healthz/route.ts` | Healthcheck HTTP da aplicação |
| `scripts/healthcheck.mjs` | Verificação de saúde usada pela imagem |
| `.github/workflows/docker.yml` | Validação, publicação Docker Hub e deploy SSH |
| `scripts/deploy-vps.sh` | Acesso SSH e atualização do Compose na VPS |

O prebuild sincroniza `public/examples/` com o conteúdo mostrado nos guias. Novas páginas em `docPages` são incluídas na exportação por `generateStaticParams`. O site é servido na raiz do domínio/subdomínio.

Este repositório hospeda a documentação do SHANKS. Iniciar a imagem do site não instala nem inicia o cluster Hadoop/Spark descrito nos exemplos.
