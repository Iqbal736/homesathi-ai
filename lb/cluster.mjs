import http from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");

const LB_HOST = process.env.LB_HOST || "127.0.0.1";
const LB_PORT = Number(process.env.LB_PORT || 3000);
const WORKER_COUNT = Math.max(2, Number(process.env.LB_WORKERS || 2));
const BASE_WORKER_PORT = Number(process.env.LB_BASE_PORT || 3001);

const workers = [];
let rrCursor = 0;
let totalProxied = 0;

function spawnWorker(index) {
  const port = BASE_WORKER_PORT + index;
  const child = spawn(
    process.execPath,
    [nextBin, "start", "-H", "127.0.0.1", "-p", String(port)],
    {
      cwd: rootDir,
      env: { ...process.env, PORT: String(port) },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );

  const worker = {
    index,
    port,
    pid: child.pid,
    healthy: false,
    activeConnections: 0,
    requestsServed: 0,
    failures: 0,
    child,
  };

  child.stdout?.on("data", (chunk) => {
    const text = chunk.toString();
    if (text.includes("Ready in")) {
      worker.healthy = true;
      console.log(`[LB] Worker #${index + 1} ready on 127.0.0.1:${port} (PID ${child.pid})`);
    }
  });

  child.stderr?.on("data", (chunk) => {
    process.stderr.write(`[W${index + 1}] ${chunk}`);
  });

  child.on("exit", (code) => {
    worker.healthy = false;
    console.warn(`[LB] Worker #${index + 1} (port ${port}) exited with code ${code}. Restarting...`);
    setTimeout(() => {
      const replacement = spawnWorker(index);
      workers[index] = replacement;
    }, 1500);
  });

  return worker;
}

for (let i = 0; i < WORKER_COUNT; i++) {
  workers.push(spawnWorker(i));
}

// Active health check loop against /api/health
setInterval(() => {
  for (const w of workers) {
    const req = http.get(
      { host: "127.0.0.1", port: w.port, path: "/api/health", timeout: 2500 },
      (res) => {
        w.healthy = res.statusCode === 200;
        res.resume();
      }
    );
    req.on("error", () => {
      w.healthy = false;
    });
    req.on("timeout", () => {
      req.destroy();
      w.healthy = false;
    });
  }
}, 5000);

function pickWorker() {
  const healthy = workers.filter((w) => w.healthy);
  const candidates = healthy.length > 0 ? healthy : workers;

  // Least-connections + round-robin tie-breaker
  let minConn = Infinity;
  for (const w of candidates) {
    if (w.activeConnections < minConn) minConn = w.activeConnections;
  }
  const tied = candidates.filter((w) => w.activeConnections === minConn);
  const chosen = tied[rrCursor % tied.length];
  rrCursor = (rrCursor + 1) % 1_000_000;
  return chosen;
}

const server = http.createServer((clientReq, clientRes) => {
  if (clientReq.url === "/lb-status") {
    const payload = JSON.stringify({
      ok: true,
      loadBalancer: "HomeSathi HTTP Cluster (Least-Connections + Round-Robin)",
      listenPort: LB_PORT,
      totalProxied,
      workers: workers.map((w) => ({
        worker: `#${w.index + 1}`,
        port: w.port,
        pid: w.pid,
        healthy: w.healthy,
        activeConnections: w.activeConnections,
        requestsServed: w.requestsServed,
        failures: w.failures,
      })),
    });
    clientRes.writeHead(200, { "Content-Type": "application/json" });
    clientRes.end(payload);
    return;
  }

  const worker = pickWorker();
  worker.activeConnections += 1;
  worker.requestsServed += 1;
  totalProxied += 1;

  const proxyReq = http.request(
    {
      host: "127.0.0.1",
      port: worker.port,
      path: clientReq.url,
      method: clientReq.method,
      headers: {
        ...clientReq.headers,
        "x-forwarded-host": clientReq.headers.host || "",
        "x-forwarded-for": clientReq.socket.remoteAddress || "127.0.0.1",
      },
    },
    (proxyRes) => {
      const headers = {
        ...proxyRes.headers,
        "x-balanced-by": "HomeSathi-LB",
        "x-worker-port": String(worker.port),
      };
      clientRes.writeHead(proxyRes.statusCode || 502, headers);
      proxyRes.pipe(clientRes, { end: true });
      proxyRes.on("end", () => {
        worker.activeConnections = Math.max(0, worker.activeConnections - 1);
      });
    }
  );

  proxyReq.on("error", () => {
    worker.activeConnections = Math.max(0, worker.activeConnections - 1);
    worker.failures += 1;
    worker.healthy = false;
    if (!clientRes.headersSent) {
      clientRes.writeHead(502, { "Content-Type": "application/json" });
    }
    clientRes.end(JSON.stringify({ error: "Upstream worker unavailable" }));
  });

  clientReq.pipe(proxyReq, { end: true });
});

server.listen(LB_PORT, LB_HOST, () => {
  console.log(
    `[LB] HomeSathi Load Balancer listening on http://${LB_HOST}:${LB_PORT} (localhost-only) across ${WORKER_COUNT} workers (${BASE_WORKER_PORT}..${
      BASE_WORKER_PORT + WORKER_COUNT - 1
    })`
  );
});

function shutdown() {
  server.close();
  for (const w of workers) {
    try {
      w.child.kill("SIGTERM");
    } catch {
      // ignore
    }
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
