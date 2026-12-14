// Upstream de teste: devolve os headers que o nginx encaminhou e finge ser o
// Next.js (X-Powered-By), para conferirmos o que o nginx altera ou esconde.
// /_next/static/* imita um arquivo estático e conta quantas vezes chegou aqui,
// para o teste ver se o nginx serviu do cache. /api/lista devolve um JSON
// grande, para o teste da compressão.
const http = require("http");

const hits = new Map();

http
  .createServer((req, res) => {
    res.setHeader("X-Powered-By", "Next.js");

    if (req.url.startsWith("/_next/static/")) {
      const count = (hits.get(req.url) ?? 0) + 1;
      hits.set(req.url, count);
      res.setHeader("Content-Type", "application/javascript");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.end(`/* upstream-hits:${count} */\n${"console.log('qualact');\n".repeat(200)}`);
      return;
    }

    if (req.url === "/api/lista") {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(Array.from({ length: 200 }, (_, id) => ({ id, nome: `Vaca ${id}` }))));
      return;
    }

    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ url: req.url, headers: req.headers }));
  })
  .listen(3000);
