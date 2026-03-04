import express from "express";
import cors from "cors";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { LogikClient } from "./client/logik-client.js";
import { createServer } from "./server.js";
import { loadConfig } from "./types/config.js";

const config = loadConfig();

const client = new LogikClient({
  tenant: config.logik.tenant,
  sector: config.logik.sector,
  runtimeToken: config.logik.runtimeToken,
  runtimeOrigin: config.logik.runtimeOrigin,
  adminToken: config.logik.adminToken,
});

const app = express();
app.use(cors());
app.use(express.json());

// Session management
const sessions = new Map<string, StreamableHTTPServerTransport>();

// MCP endpoint — handles initialize, tool calls, and other MCP requests
app.post("/mcp", async (req, res) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;

  // Existing session
  if (sessionId && sessions.has(sessionId)) {
    const transport = sessions.get(sessionId)!;
    await transport.handleRequest(req, res, req.body);
    return;
  }

  // New session — only accept initialize requests
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => crypto.randomUUID(),
  });

  transport.onclose = () => {
    const sid = transport.sessionId;
    if (sid) {
      sessions.delete(sid);
    }
  };

  const server = createServer(client);
  await server.connect(transport);

  // Store session after connect so sessionId is available
  if (transport.sessionId) {
    sessions.set(transport.sessionId, transport);
  }

  await transport.handleRequest(req, res, req.body);
});

// SSE endpoint for server-to-client notifications
app.get("/mcp", async (req, res) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;
  if (!sessionId || !sessions.has(sessionId)) {
    res.status(400).json({ error: "Invalid or missing session ID" });
    return;
  }

  const transport = sessions.get(sessionId)!;
  await transport.handleRequest(req, res);
});

// Session termination
app.delete("/mcp", async (req, res) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;
  if (!sessionId || !sessions.has(sessionId)) {
    res.status(400).json({ error: "Invalid or missing session ID" });
    return;
  }

  const transport = sessions.get(sessionId)!;
  await transport.handleRequest(req, res);
  sessions.delete(sessionId);
});

// Health check — always returns 200 so Railway's probe passes.
// The body reports whether Logik credentials are configured and reachable.
app.get("/health", async (_req, res) => {
  const configured = client.isConfigured;
  const logikReachable = configured ? await client.healthCheck() : false;

  res.status(200).json({
    status: "ok",
    logikCredentials: configured ? "configured" : "missing",
    logikApi: configured
      ? logikReachable
        ? "reachable"
        : "unreachable"
      : "not_checked",
    sessions: sessions.size,
  });
});

app.listen(config.port, "::", () => {
  console.log(`Logik MCP server listening on port ${config.port}`);
  console.log(`  MCP endpoint: http://localhost:${config.port}/mcp`);
  console.log(`  Health check: http://localhost:${config.port}/health`);
});
