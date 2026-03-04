import type { Role } from "../firewall/roles.js";

export interface AuditEntry {
  timestamp: string;
  userId: string;
  role: Role;
  toolName: string;
  params: Record<string, unknown>;
  outcome: "success" | "error" | "denied";
  durationMs: number;
  error?: string;
}

export function logAudit(entry: AuditEntry): void {
  const sanitized = { ...entry };
  // Remove potentially sensitive values from params
  if (sanitized.params) {
    sanitized.params = sanitizeParams(sanitized.params);
  }
  console.log(JSON.stringify(sanitized));
}

function sanitizeParams(
  params: Record<string, unknown>,
): Record<string, unknown> {
  const sensitive = ["token", "password", "secret", "key", "authorization"];
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(params)) {
    if (sensitive.some((s) => key.toLowerCase().includes(s))) {
      result[key] = "[REDACTED]";
    } else {
      result[key] = value;
    }
  }

  return result;
}
