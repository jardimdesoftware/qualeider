#!/usr/bin/env node
/**
 * Prints de evidência da operação em produção (usado por
 * .github/workflows/ops-observabilidade.yml):
 *
 *   node capture-ops-evidence.cjs <pasta-de-saída>
 *
 * Espera um túnel SSH aberto para a VM com as portas administrativas, que lá
 * escutam só em 127.0.0.1: Grafana (3002), Prometheus (9090) e Portainer (9443).
 * As senhas chegam por GRAFANA_PASSWORD e PORTAINER_PASSWORD, já mascaradas no
 * log do Actions.
 */
const { chromium } = require("playwright");
const { join } = require("node:path");

const out = process.argv[2];
if (!out) {
  console.error("Uso: node capture-ops-evidence.cjs <pasta-de-saída>");
  process.exit(1);
}

const GRAFANA = "http://localhost:3002";
const PROMETHEUS = "http://localhost:9090";
const PORTAINER = "https://localhost:9443";

const shot = async (page, name) => {
  await page.screenshot({ path: join(out, name), fullPage: true });
  console.log(`print: ${name}`);
};

async function grafana(context) {
  const page = await context.newPage();
  await page.goto(`${GRAFANA}/login`);
  await page.locator('input[name="user"]').fill("admin");
  await page.locator('input[name="password"]').fill(process.env.GRAFANA_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });

  await page.goto(`${GRAFANA}/d/qualact-api?orgId=1&from=now-30m&to=now&refresh=`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(8_000);
  await shot(page, "01-grafana-dashboard-qualact-api.png");

  await page.goto(`${GRAFANA}/connections/datasources`);
  await page.waitForLoadState("networkidle");
  await shot(page, "02-grafana-datasources.png");
  await page.close();
}

async function prometheus(context) {
  const page = await context.newPage();
  await page.goto(`${PROMETHEUS}/targets`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2_000);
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

  // Versões novas do Portainer autenticam por cookie; as antigas, por JWT no
  // localStorage. Tenta os dois para descobrir o id do ambiente local.
  const endpoints = await page.evaluate(async () => {
    let response = await fetch("/api/endpoints", { credentials: "include" });
    if (!response.ok) {
      const raw = window.localStorage.getItem("portainer.JWT");
      if (!raw) return [];
      response = await fetch("/api/endpoints", { headers: { Authorization: `Bearer ${JSON.parse(raw)}` } });
    }
    return response.ok ? response.json() : [];
  });
  if (endpoints.length > 0) {
    await page.goto(`${PORTAINER}/#!/${endpoints[0].Id}/docker/containers`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(4_000);
    await shot(page, "05-portainer-containers.png");
  }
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
      console.error(`${step.name} falhou:`, error.message);
    }
  }
  await browser.close();
  process.exit(failures === 0 ? 0 : 1);
})();
