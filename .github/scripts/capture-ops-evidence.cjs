#!/usr/bin/env node
/**
 * Prints de evidência da operação em produção (usado por
 * .github/workflows/ops-observabilidade.yml):
 *
 *   node capture-ops-evidence.cjs <pasta-de-saída>
 *
 * Roda na própria VM, num container do Playwright na rede do host, porque as
 * portas administrativas só escutam em 127.0.0.1: Grafana (3002), Prometheus
 * (9090) e Portainer (9443). As senhas chegam por GRAFANA_PASSWORD e
 * PORTAINER_PASSWORD, num env-file que só existe durante a execução.
 */
const { chromium } = require("playwright");
const { join } = require("node:path");

const out = process.argv[2];
if (!out) {
  console.error("Uso: node capture-ops-evidence.cjs <pasta-de-saída>");
  process.exit(1);
}

const GRAFANA = "http://127.0.0.1:3002";
const PROMETHEUS = "http://127.0.0.1:9090";
const PORTAINER = "https://127.0.0.1:9443";

const shot = async (page, name, fullPage = true) => {
  await page.screenshot({ path: join(out, name), fullPage });
  console.log(`print: ${name}`);
};

async function grafana(context) {
  const page = await context.newPage();
  await page.goto(`${GRAFANA}/login`);
  await page.locator('input[name="user"]').fill("admin");
  await page.locator('input[name="password"]').fill(process.env.GRAFANA_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });

  // O Grafana 11 desenha os painéis depois do load; espera um título de painel
  // e o primeiro gráfico antes do print.
  await page.goto(`${GRAFANA}/d/qualact-api?orgId=1&from=now-30m&to=now`);
  await page.getByText("Requisições por segundo").first().waitFor({ timeout: 60_000 });
  await page.locator("canvas").first().waitFor({ timeout: 60_000 }).catch(() => {});
  await page.waitForTimeout(6_000);
  await shot(page, "01-grafana-dashboard-qualact-api.png", false);

  await page.goto(`${GRAFANA}/connections/datasources`);
  await page.waitForLoadState("networkidle");
  await shot(page, "02-grafana-datasources.png");
  await page.close();
}

async function prometheus(context) {
  const page = await context.newPage();
  // A interface do Prometheus fica consultando a API, então nunca chega a
  // networkidle; espera o job da API aparecer.
  await page.goto(`${PROMETHEUS}/targets`, { waitUntil: "domcontentloaded" });
  await page.getByText("qualeider-api").first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(3_000);
  await shot(page, "03-prometheus-targets.png");
  await page.close();
}

async function portainer(context) {
  const page = await context.newPage();
  await page.goto(`${PORTAINER}/#!/auth`);
  await page.locator("#username").fill("admin");
  await page.locator("#password").fill(process.env.PORTAINER_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/#!\/(home|wizard)/, { timeout: 30_000 });
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(2_000);
  await shot(page, "04-portainer-ambientes.png");

  // Entra no ambiente local pelo botão do card e abre a lista de containers.
  await page.getByRole("button", { name: /Live connect/ }).first().click();
  await page.waitForURL(/docker\/dashboard/, { timeout: 60_000 });
  await page.getByRole("link", { name: "Containers" }).first().click();
  await page.getByText("qualeider-backend").first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(3_000);
  await shot(page, "05-portainer-containers.png");
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    // O Portainer usa certificado autoassinado; o acesso é só pelo túnel local.
    ignoreHTTPSErrors: true,
  });
  let failures = 0;
  for (const step of [grafana, prometheus, portainer]) {
    try {
      await step(context);
    } catch (error) {
      failures += 1;
      console.error("%s falhou: %s", step.name, error.message);
    }
  }
  await browser.close();
  process.exit(failures === 0 ? 0 : 1);
})();
