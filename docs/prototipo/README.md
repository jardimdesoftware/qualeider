# Protótipo das telas do QuaLact

Protótipo de alta fidelidade feito a partir da versão **v0.10.0** (imagens do GHCR), rodando localmente com dados de demonstração: 6 vacas e 20 dias de coleta.

As telas mostram o produto entregue e servem de referência visual para as user stories da [Wiki](https://github.com/jardimdesoftware/qualeider/wiki/User-Stories). Cada tela tem uma versão desktop (1440×900) e uma mobile (390×844).

## Fluxo de navegação

```mermaid
flowchart LR
  L[01 Login] -->|Entrar| P[03 Painel]
  L -->|Esqueci minha senha| E[02 Recuperar senha]
  P --> R[04 Meus Animais]
  P --> C[05 Coleta diária]
  P --> U[06 Funcionários]
  C -->|Finalizar coleta| P
```

## Telas

| # | Tela | User stories | Desktop | Mobile |
|---|---|---|---|---|
| 01 | Login (e-mail e senha ou Google institucional) | US-01, US-03 | [01-login.png](01-login.png) | [01-login-mobile.png](01-login-mobile.png) |
| 02 | Recuperar senha | US-04 | [02-esqueci-senha.png](02-esqueci-senha.png) | [02-esqueci-senha-mobile.png](02-esqueci-senha-mobile.png) |
| 03 | Painel com produção do mês, gráficos e rebanho | US-15 | [03-painel.png](03-painel.png) | [03-painel-mobile.png](03-painel-mobile.png) |
| 04 | Meus Animais (cadastro, edição e inativação) | US-07, US-09 | [04-rebanho.png](04-rebanho.png) | [04-rebanho-mobile.png](04-rebanho-mobile.png) |
| 05 | Registrar coleta diária por vaca | US-10, US-11, US-12 | [05-coleta-diaria.png](05-coleta-diaria.png) | [05-coleta-diaria-mobile.png](05-coleta-diaria-mobile.png) |
| 06 | Funcionários (e-mails autorizados) | US-02, US-05 | [06-usuarios.png](06-usuarios.png) | [06-usuarios-mobile.png](06-usuarios-mobile.png) |

### Painel (desktop)

![Painel](03-painel.png)

### Meus Animais (mobile)

<img src="04-rebanho-mobile.png" alt="Meus Animais no celular" width="320">

## Como gerar de novo

1. Suba a stack de produção localmente com as imagens da versão desejada (`docker-compose.prod.yml`, `BACKEND_TAG` e `FRONTEND_TAG`).
2. Entre com o admin de teste embutido (`DEFAULT_ACCOUNTS_DISABLED` vazio).
3. Cadastre os dados de demonstração e capture as telas com o Playwright nos dois tamanhos de tela.
