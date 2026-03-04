import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { LogikClient } from "./client/logik-client.js";
import type { Role } from "./firewall/roles.js";
import { checkAccess } from "./firewall/check-access.js";
import { logAudit } from "./audit/logger.js";
import { LogikApiError } from "./types/logik.js";

import {
  startConfigurationSchema,
  startConfigurationMeta,
  startConfigurationHandler,
} from "./tools/runtime/start-configuration.js";
import {
  getConfigurationSchema,
  getConfigurationMeta,
  getConfigurationHandler,
} from "./tools/runtime/get-configuration.js";
import {
  updateConfigurationSchema,
  updateConfigurationMeta,
  updateConfigurationHandler,
} from "./tools/runtime/update-configuration.js";
import {
  saveConfigurationSchema,
  saveConfigurationMeta,
  saveConfigurationHandler,
} from "./tools/runtime/save-configuration.js";
import {
  getSetSchema,
  getSetMeta,
  getSetHandler,
} from "./tools/runtime/get-set.js";
import {
  getBomSchema,
  getBomMeta,
  getBomHandler,
} from "./tools/runtime/get-bom.js";
import {
  getSalesBomSchema,
  getSalesBomMeta,
  getSalesBomHandler,
} from "./tools/runtime/get-sales-bom.js";
import {
  getManufacturingBomSchema,
  getManufacturingBomMeta,
  getManufacturingBomHandler,
} from "./tools/runtime/get-manufacturing-bom.js";
import {
  getCustomBomSchema,
  getCustomBomMeta,
  getCustomBomHandler,
} from "./tools/runtime/get-custom-bom.js";
import {
  getLayoutSchema,
  getLayoutMeta,
  getLayoutHandler,
} from "./tools/runtime/get-layout.js";

export function createServer(client: LogikClient): McpServer {
  const server = new McpServer({
    name: "logik-mcp",
    version: "0.1.0",
  });

  // Helper: wrap a tool handler with firewall check and audit logging
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function wrapHandler(
    toolName: string,
    handler: (client: LogikClient, params: any) => Promise<{ content: Array<{ type: "text"; text: string }> }>,
  ) {
    return async (params: Record<string, unknown>, _extra: unknown) => {
      const role: Role = (process.env.LOGIK_USER_ROLE as Role) ?? "viewer";
      const userId = process.env.LOGIK_USER_ID ?? "anonymous";
      const start = Date.now();

      try {
        checkAccess(role, toolName);
      } catch (err) {
        logAudit({
          timestamp: new Date().toISOString(),
          userId,
          role,
          toolName,
          params: params as Record<string, unknown>,
          outcome: "denied",
          durationMs: Date.now() - start,
          error: err instanceof Error ? err.message : "Access denied",
        });
        return {
          content: [
            {
              type: "text" as const,
              text: `Access denied: role "${role}" cannot invoke "${toolName}".`,
            },
          ],
          isError: true,
        };
      }

      try {
        const result = await handler(client, params);
        logAudit({
          timestamp: new Date().toISOString(),
          userId,
          role,
          toolName,
          params: params as Record<string, unknown>,
          outcome: "success",
          durationMs: Date.now() - start,
        });
        return result;
      } catch (err) {
        const errorMessage =
          err instanceof LogikApiError
            ? `Logik API error (${err.status}) at ${err.endpoint}: ${err.message}`
            : err instanceof Error
              ? err.message
              : "Unknown error";

        logAudit({
          timestamp: new Date().toISOString(),
          userId,
          role,
          toolName,
          params: params as Record<string, unknown>,
          outcome: "error",
          durationMs: Date.now() - start,
          error: errorMessage,
        });

        return {
          content: [{ type: "text" as const, text: `Error: ${errorMessage}` }],
          isError: true,
        };
      }
    };
  }

  // Register all Phase 1 runtime tools
  server.tool(
    startConfigurationMeta.name,
    startConfigurationMeta.description,
    startConfigurationSchema,
    wrapHandler(startConfigurationMeta.name, startConfigurationHandler),
  );

  server.tool(
    getConfigurationMeta.name,
    getConfigurationMeta.description,
    getConfigurationSchema,
    wrapHandler(getConfigurationMeta.name, getConfigurationHandler),
  );

  server.tool(
    updateConfigurationMeta.name,
    updateConfigurationMeta.description,
    updateConfigurationSchema,
    wrapHandler(updateConfigurationMeta.name, updateConfigurationHandler),
  );

  server.tool(
    saveConfigurationMeta.name,
    saveConfigurationMeta.description,
    saveConfigurationSchema,
    wrapHandler(saveConfigurationMeta.name, saveConfigurationHandler),
  );

  server.tool(
    getSetMeta.name,
    getSetMeta.description,
    getSetSchema,
    wrapHandler(getSetMeta.name, getSetHandler),
  );

  server.tool(
    getBomMeta.name,
    getBomMeta.description,
    getBomSchema,
    wrapHandler(getBomMeta.name, getBomHandler),
  );

  server.tool(
    getSalesBomMeta.name,
    getSalesBomMeta.description,
    getSalesBomSchema,
    wrapHandler(getSalesBomMeta.name, getSalesBomHandler),
  );

  server.tool(
    getManufacturingBomMeta.name,
    getManufacturingBomMeta.description,
    getManufacturingBomSchema,
    wrapHandler(getManufacturingBomMeta.name, getManufacturingBomHandler),
  );

  server.tool(
    getCustomBomMeta.name,
    getCustomBomMeta.description,
    getCustomBomSchema,
    wrapHandler(getCustomBomMeta.name, getCustomBomHandler),
  );

  server.tool(
    getLayoutMeta.name,
    getLayoutMeta.description,
    getLayoutSchema,
    wrapHandler(getLayoutMeta.name, getLayoutHandler),
  );

  return server;
}
