# Teste k6 do QuaLact: 14/12/2026

Nova execução pedida pelo [relatório de 11/11/2026](RELATORIO-K6-CAPACIDADE-2026-11-11.md), depois das sugestões 1 e 2 (gzip e cache de `/_next/static` no nginx do stack, #478). Elas estão em produção desde o deploy da v0.10.0.

## O que mudou em produção desde novembro

| Item | Novembro | Dezembro |
|---|---|---|
| Versão | v0.9.x | v0.10.0 |
| gzip no nginx do stack | desligado (o Next.js já comprimia HTML e JS) | ligado para HTML, CSS, JS, JSON e SVG (`gzip_proxied any`) |
| Cache de `/_next/static` | não havia; todo arquivo passava pelo Node.js | `proxy_cache` de 30 dias no nginx |
| Observabilidade na VM | desligada | Prometheus, Loki, Promtail, Tempo, OTel Collector, cAdvisor, Grafana e Portainer ligados |

Conferência em produção:
- `/login` sai com `Content-Encoding: gzip`;
- os chunks de `/_next/static` saem com gzip e `Cache-Control: public, max-age=31536000, immutable`.

A VM tem 1 OCPU, é compartilhada com o EduTrace e agora também roda os 8 containers de observabilidade.

## Carga controlada (`k6 production`)

Execução: GitHub Actions `49214351444`. 10 usuários virtuais por 1 minuto, nas rotas públicas `/` e `/login`.

| Métrica | Nov/2026 (`42946387352`) | Dez/2026 (`49214351444`) |
|---|---:|---:|
| Requisições | 822 | 900 |
| Falhas | 0% | 0% |
| Latência média | 76,3 ms | 39,0 ms |
| Latência p95 | 123,0 ms | 106,1 ms |

Na carga de uso real, a latência média caiu pela metade e o p95 caiu 14%. Todas as 600 checagens passaram.

## Capacidade por patamar (`k6 capacity production`)

Execução: GitHub Actions `49214520119`. Patamares de 50, 100, 150 e 200 usuários virtuais, 20 segundos cada. Limite de qualidade: p95 abaixo de 750 ms.

| Usuários virtuais | p95 nov/2026 | p95 dez/2026 | Limite de 750 ms |
|---:|---:|---:|---|
| 50 | 279,5 ms | 533,4 ms | Dentro |
| 100 | 1.264,1 ms | 1.801,0 ms | Acima |
| 150 | 4.192,3 ms | 4.553,7 ms | Acima |
| 200 | 6.853,9 ms | 7.440,9 ms | Acima |

Foram 9.293 requisições sem nenhuma falha. As 6.177 checagens passaram. O workflow terminou como *failure* porque os thresholds de latência dos patamares de 100 a 200 usuários não passaram. O sistema não caiu.

## Leitura dos resultados

- O gzip e o cache de estáticos tiraram trabalho do Node.js. Isso aparece na carga leve: média de 76 para 39 ms.
- Nos patamares altos, o p95 piorou um pouco. O gargalo continua o mesmo do relatório de novembro: cada acesso a `/` e `/login` renderiza a página no servidor (SSR), porque o nonce da CSP muda a cada requisição. Com isso, as renderizações enfileiram num único container Node.js.
- A CPU disponível também diminuiu. A mesma OCPU agora divide espaço com a stack de observabilidade (scrapes do Prometheus a cada 15 s, ingestão de logs e traces).
- Para o uso esperado (poucos vaqueiros e um administrador), 50 usuários simultâneos ficam em 533 ms, dentro do limite.

## Próximos passos

As sugestões 1 e 2 estão aplicadas. Para passar de 100 usuários abaixo de 750 ms, o relatório de novembro já aponta as sugestões que atacam o SSR:
- 3: duas réplicas do frontend;
- 4: CSP por hash nas páginas públicas, permitindo páginas estáticas;
- 5: mais CPU para a VM.

## Evidências

- `k6-run-49214351444/k6-qualeider-summary.json`
- `k6-capacity-levels-49214520119/k6-qualeider-capacity-summary.json`
