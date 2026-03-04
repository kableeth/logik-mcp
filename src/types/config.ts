export interface ServerConfig {
  logik: {
    tenant: string;
    sector: string;
    runtimeToken: string;
    runtimeOrigin: string;
    adminToken: string;
  };
  port: number;
  nodeEnv: string;
}

/** Returns true if the minimum Logik credentials are configured. */
export function isLogikConfigured(config: ServerConfig): boolean {
  return !!(
    config.logik.tenant &&
    config.logik.sector &&
    config.logik.runtimeToken &&
    config.logik.runtimeOrigin
  );
}

export function loadConfig(): ServerConfig {
  // Credentials are optional at startup — the server will start and serve
  // health checks even without them.  Tools will fail gracefully at call time.
  return {
    logik: {
      tenant: process.env.LOGIK_TENANT ?? "",
      sector: process.env.LOGIK_SECTOR ?? "",
      runtimeToken: process.env.LOGIK_RUNTIME_TOKEN ?? "",
      runtimeOrigin: process.env.LOGIK_RUNTIME_ORIGIN ?? "",
      adminToken: process.env.LOGIK_ADMIN_TOKEN ?? "",
    },
    port: parseInt(process.env.PORT ?? "3001", 10),
    nodeEnv: process.env.NODE_ENV ?? "development",
  };
}
