# Proxy central da VPS: Caddy + Nginx

Uma infraestrutura compartilhada atende o SHANKS e os outros containers da VPS.

| Componente | Responsabilidade |
| --- | --- |
| Caddy | Entrada nas portas 80/443, certificados publicos, renovacao e redirecionamento HTTPS. |
| Nginx central | Roteamento por dominio, upstreams/balanceamento, limites e demais regras HTTP. |
| Nginx dentro da imagem SHANKS | Servir apenas o HTML, CSS, JavaScript e os arquivos do site. |

O Caddy encaminha para `nginx-central:80`. O Nginx central encaminha o dominio `shanks.com.br` para o alias Docker `shanks-site:80`. Somente o Caddy publica portas na VPS; o Nginx central e as aplicacoes usam a rede interna `proxy`.

## Configuracao inicial, uma vez na VPS

Crie a pasta `~/proxy` com estes arquivos, copiando o conteudo dos exemplos deste diretorio:

- `~/proxy/compose.yaml`: [compose.yaml](compose.yaml).
- `~/proxy/caddy/Caddyfile`: [Caddyfile](caddy/Caddyfile).
- `~/proxy/nginx/default.conf`: [default.conf](nginx/default.conf).

Nenhum codigo-fonte da aplicacao e necessario na VPS. Estes sao arquivos de infraestrutura compartilhada.

Crie a rede uma vez e inicie o proxy:

```bash
docker network inspect proxy >/dev/null 2>&1 || docker network create proxy
cd ~/proxy
docker compose up -d
```

O DNS de `shanks.com.br` deve apontar para esta VPS. As portas publicas 80 e 443 devem chegar ao Caddy e estar livres para ele. Os volumes `caddy_data` e `caddy_config` preservam os dados gerenciados pelo Caddy, incluindo os certificados.

Salve o Compose da aplicacao em `~/shanks-front/docker-compose.yml`, conforme o README principal. Ele usa a rede externa `proxy` e o alias `shanks-site`. Depois de publicar a imagem:

```bash
cd ~/shanks-front
docker compose -f docker-compose.yml pull
docker compose -f docker-compose.yml up -d
```

O deploy via SSH continua executando somente esses comandos na pasta da aplicacao; ele nao altera nem reinicia o proxy central.

## Balanceamento e atualizacao dos containers

O upstream `shanks_backend` usa o DNS interno do Docker com `resolve` e uma zona compartilhada. Quando o container e recriado, o Nginx pode atualizar os enderecos do backend sem reload, respeitando o intervalo de cache DNS configurado.

Para experimentar replicas do site, todos os containers devem oferecer o mesmo conteudo e compartilhar o alias do servico. Por exemplo:

```bash
cd ~/shanks-front
docker compose -f docker-compose.yml up -d --scale site=2
```

As replicas nao publicam portas no host, evitando conflito entre elas. O upstream distribui requisicoes entre os enderecos retornados pelo Docker.

## Rate limit

`nginx/default.conf` define uma zona de exemplo de 10 requisicoes/segundo por chave de cliente. Para aplicar o limite ao SHANKS, escolha a politica desejada e descomente:

```nginx
limit_req zone=shanks_per_ip burst=40 nodelay;
```

O status para excesso esta configurado como 429. O exemplo fica desativado ate voce definir os limites, especialmente porque uma pagina solicita varios arquivos ao mesmo tempo.

O Caddy define `X-Forwarded-For` a partir da conexao do cliente; o Nginx usa esse valor para o log e a zona de limite. Mantenha o Nginx central sem portas publicadas e a rede `proxy` restrita a servicos de confianca. Se adicionar uma CDN antes do Caddy, ajuste a configuracao de proxies confiaveis conforme a documentacao do Caddy.

## Adicionar outras aplicacoes

1. Conecte o Compose da nova aplicacao a rede externa `proxy`, com um alias proprio.
2. Adicione ao Nginx central um upstream e um bloco `server` para o dominio da aplicacao.
3. Adicione o dominio no Caddyfile, encaminhando para `nginx-central:80`. O Nginx continua escolhendo o backend; o Caddy precisa conhecer o dominio para gerenciar seu certificado.
4. Aponte o DNS para a VPS, valide e recarregue as configuracoes.

O proxy da aplicacao usa a porta interna do container, e nao uma porta publicada no host.

## Validar e recarregar

```bash
cd ~/proxy
docker compose exec -T nginx-central nginx -t
docker compose exec -T caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile

docker compose exec -T nginx-central nginx -s reload
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

Para acompanhar:

```bash
docker compose ps
docker compose logs --tail=100 caddy nginx-central
```

Referencias: [Caddy no Docker](https://caddyserver.com/docs/running#docker-compose), [upstreams do Nginx](https://nginx.org/en/docs/http/ngx_http_upstream_module.html), [rate limit](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html).
