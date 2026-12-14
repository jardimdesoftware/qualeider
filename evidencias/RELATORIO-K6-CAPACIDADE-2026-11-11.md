# Teste k6 de capacidade do QuaLeiDer — 11/11/2026

## Como foi executado

- Alvo: `https://alexandrejota.me`.
- Cenário somente leitura nas rotas públicas `/` e `/login`.
- Primeiro teste: rampa progressiva de 10 até 200 usuários virtuais.
- Segundo teste: patamares isolados de 50, 100, 150 e 200 usuários virtuais,
  mantidos por 20 segundos cada.
- Critério de degradação: latência p95 igual ou superior a 750 ms.
- Salvaguardas: interrupção automática acima de 2% de falhas ou abaixo de 98%
  de checks aprovados.

## Resultado da rampa

- Execução: GitHub Actions `42949770381`.
- Pico: 200 usuários virtuais.
- 12.402 requisições e 4.134 iterações.
- 0% de falhas e 8.268 checks aprovados.
- Latência p95 geral: 848,47 ms.
- O sistema continuou disponível, mas apresentou degradação de latência.

## Resultado por patamar

Execução: GitHub Actions `42950627554`.

| Usuários virtuais | Latência p95 | Avaliação pelo limite de 750 ms |
|---:|---:|---|
| 50 | 279,49 ms | Dentro do limite |
| 100 | 1.264,12 ms | Sobrecarregado |
| 150 | 4.192,32 ms | Sobrecarregado |
| 200 | 6.853,90 ms | Sobrecarregado |

Foram realizadas 11.127 requisições, sem falhas e sem checks reprovados. A
degradação começa entre 50 e 100 usuários virtuais; 100 usuários já excedem o
limite de qualidade adotado. Isso não representa queda do sistema, e sim aumento
relevante do tempo de resposta nas páginas públicas testadas.

## Evidências

- `k6-capacity-run-42949770381/k6-qualeider-capacity-summary.json`.
- `k6-capacity-levels-42950627554/k6-qualeider-capacity-summary.json`.

## Análise do gargalo

- As rotas testadas (`/` e `/login`) são páginas do frontend Next.js. Elas
  não dependem da API nem do banco, então o gargalo está no frontend e na VM,
  não no PostgreSQL.
- O `src/proxy.ts` gera um nonce de CSP novo a cada requisição. Por isso, as
  páginas não podem ser servidas como estáticas: cada acesso renderiza a página
  no servidor (SSR) dentro de um único container Node.js.
- Até 50 usuários, o processo do Next.js dá conta (p95 de 279 ms). Entre 50 e
  100, as renderizações começam a enfileirar no event loop e o p95 sobe para
  1,26 s. Acima disso, a fila cresce de forma quase linear (4,2 s com 150 e
  6,9 s com 200), sem erros: o sistema fica lento, mas não cai.
- A VM é compartilhada com outro sistema (EduTrace), o que reduz a CPU
  disponível nos picos.
- O nginx do stack não guarda em cache os arquivos estáticos de
  `/_next/static`, então todo arquivo passa pelo Node.js. A compressão já
  existia: o próprio Next.js entrega HTML e JS com gzip; faltava só nas
  respostas JSON da API. *(Correção em 14/12/2026.)*

## Sugestões de correção

| # | Sugestão | Efeito esperado | Esforço |
|---|---|---|---|
| 1 | Servir `/_next/static` direto do nginx, com `Cache-Control: immutable` e `gzip` | Tira do Node.js todo o tráfego de JS/CSS | Baixo |
| 2 | Ligar `gzip` no nginx para HTML, JSON e JS | Respostas menores e menos tempo de envio | Baixo |
| 3 | Rodar 2 réplicas do frontend atrás do nginx (`upstream` com balanceamento) | Dobra a capacidade de SSR | Médio |
| 4 | Usar CSP por hash na landing e no login, permitindo páginas estáticas (ISR) | Páginas públicas sem SSR por requisição | Médio |
| 5 | Separar o QuaLact numa VM própria ou aumentar a shape da VM | Mais CPU nos picos | Depende do orçamento |

O uso real esperado é pequeno: uma coleta por ordenha, feita por poucos
vaqueiros e um administrador. Com 50 usuários simultâneos o p95 fica em 279 ms,
bem abaixo do limite. Por isso, as sugestões 1 e 2 bastam para a escala atual;
as demais ficam para quando o sistema atender mais fazendas.

## Próxima execução

Depois de aplicar as sugestões 1 e 2, rodar de novo o workflow
**k6 capacity production** com os mesmos patamares (50, 100, 150 e 200 VUs) e
comparar o p95 de cada patamar com esta tabela. A meta é manter 100 VUs abaixo
de 750 ms. O resultado vai num novo relatório datado nesta pasta.

> **Atualização em 14/12/2026:** as sugestões 1 e 2 entraram com o #478. A nova
> execução está em [RELATORIO-K6-2026-12-14.md](RELATORIO-K6-2026-12-14.md).
