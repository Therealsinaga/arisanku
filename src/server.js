// ArisanKu local demo server. Serves the web UI and a tiny JSON API that
// wraps src/arisan.js. Runs only on localhost; testnet keys generated for
// the demo never leave this machine. No database, no accounts, no cookies.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createCircle,
  contribute,
  payout,
  accountState,
  explorerTx,
} from "./arisan.js";

const PUBLIC_DIR = fileURLToPath(new URL("../public", import.meta.url));
const PORT = process.env.PORT || 3000;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

const api = {
  "POST /api/circle": async (body) => createCircle(body),

  "POST /api/contribute": async (body) => {
    const hash = await contribute(body);
    return { hash, explorer: explorerTx(hash) };
  },

  "POST /api/payout": async (body) => {
    const hash = await payout(body);
    return { hash, explorer: explorerTx(hash) };
  },

  "GET /api/account": async (_body, url) =>
    accountState(url.searchParams.get("id")),
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const route = `${req.method} ${url.pathname}`;

  if (api[route]) {
    try {
      const body = req.method === "POST" ? await readJson(req) : {};
      sendJson(res, 200, await api[route](body, url));
    } catch (err) {
      const detail =
        err?.response?.data?.extras?.result_codes || err.message;
      sendJson(res, 400, { error: String(detail?.transaction || detail) });
    }
    return;
  }

  // Static files from public/ only.
  const path = normalize(join(PUBLIC_DIR, url.pathname === "/" ? "index.html" : url.pathname));
  if (!path.startsWith(PUBLIC_DIR)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const file = await readFile(path);
    res.writeHead(200, { "content-type": MIME[extname(path)] || "application/octet-stream" });
    res.end(file);
  } catch {
    res.writeHead(404).end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`ArisanKu running at http://localhost:${PORT}  (Stellar TESTNET)`);
});
