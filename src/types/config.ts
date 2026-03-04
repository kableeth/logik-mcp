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

export function loadConfig(): ServerConfig {
  const required = (key: string): string => {
    const value = process.env[key];
    if (!value) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
  };

  return {
    logik: {
      tenant: required("LOGIK_TENANT"),
      sector: required("LOGIK_SECTOR"),
      runtimeToken: required("LOGIK_RUNTIME_TOKEN"),
      runtimeOrigin: required("LOGIK_RUNTIME_ORIGIN"),
      adminToken: process.env.LOGIK_ADMIN_TOKEN ?? "",
    },
    port: parseInt(process.env.PORT ?? "3001", 10),
    nodeEnv: process.env.NODE_ENV ?? "development",
  };
}
