import { type Role, getToolCategory, getRolePermissions } from "./roles.js";

export class AccessDeniedError extends Error {
  constructor(
    public readonly role: Role,
    public readonly toolName: string,
  ) {
    super(
      `Access denied: role "${role}" cannot invoke tool "${toolName}"`,
    );
    this.name = "AccessDeniedError";
  }
}

export function checkAccess(role: Role, toolName: string): void {
  const category = getToolCategory(toolName);
  if (!category) {
    throw new AccessDeniedError(role, toolName);
  }

  const permissions = getRolePermissions(role);
  if (!permissions.includes(category)) {
    throw new AccessDeniedError(role, toolName);
  }
}
