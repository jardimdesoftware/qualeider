# Observabilidade e Portainer em produção: 14/12/2026

Prints gerados pelo workflow **Observabilidade e Portainer em produção** (`.github/workflows/ops-observabilidade.yml`), no run [49219676993](https://github.com/jardimdesoftware/qualeider/actions/runs/49219676993). O Playwright roda na própria VM, porque as interfaces escutam só em `127.0.0.1`.

| Print | O que mostra |
|---|---|
| [01-grafana-dashboard-qualact-api.png](01-grafana-dashboard-qualact-api.png) | Painel **QuaLact — API** com dados reais dos últimos 30 minutos: requisições por segundo, erros 5xx, latência p50/p95/p99, API no ar, memória do Node.js, atraso do event loop e logs do backend vindos do Loki |
| [02-grafana-datasources.png](02-grafana-datasources.png) | Datasources Prometheus, Loki e Tempo provisionados no Grafana |
| [03-prometheus-targets.png](03-prometheus-targets.png) | Targets `containers` (cAdvisor), `prometheus` e `qualeider-api` (backend), todos **UP** |
| [04-portainer-ambientes.png](04-portainer-ambientes.png) | Portainer CE com o ambiente local **Up**: 3 stacks, 15 containers, 8 volumes e 21 imagens na VM de 1 CPU |

A checagem do mesmo run, no resumo do job, confirmou:
- Prometheus e Loki com health **OK** no Grafana;
- 20 traces recentes do serviço `qualeider-backend` no Tempo.
