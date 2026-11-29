// Local bridge for the Brave extension.
//
// The app cannot read Brave's cookies (different browser, encrypted profile),
// so the extension does the reading inside Brave and posts the result here.
// Loopback only; accepts nothing but a snapshot payload.
import http from "node:http";

const MAX_BODY = 2 * 1024 * 1024;

function json(res, code, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(code, { "content-type": "application/json", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

export const BRIDGE_PORT = 8788;

export function startBridge({ onSnapshot, onPing }) {
  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === "GET" && req.url === "/ping") {
      json(res, 200, { ok: true, app: "achievement-book", ...(onPing ? onPing() : {}) });
      return;
    }

    if (req.method === "POST" && req.url === "/ingest") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > MAX_BODY) req.destroy();
      });
      req.on("end", async () => {
        try {
          const payload = JSON.parse(body);
          const result = await onSnapshot(payload);
          json(res, 200, { ok: true, ...result });
        } catch (err) {
          json(res, 400, { ok: false, error: String((err && err.message) || err) });
        }
      });
      return;
    }

    json(res, 404, { ok: false, error: "not found" });
  });

  server.on("error", (err) => {
    // A second app instance must not die because the port is taken.
    console.error("bridge:", err.code || err.message);
  });

  server.listen(BRIDGE_PORT, "127.0.0.1");
  return {
    port: BRIDGE_PORT,
    close: () => server.close()
  };
}
