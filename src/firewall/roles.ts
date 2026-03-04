export type Role = "admin" | "configurator" | "viewer";

export type ToolCategory =
  | "runtime_write"
  | "runtime_read"
  | "admin_read"
  | "admin_write";

const ROLE_PERMISSIONS: Record<Role, ToolCategory[]> = {
  admin: ["runtime_write", "runtime_read", "admin_read", "admin_write"],
  configurator: ["runtime_write", "runtime_read"],
  viewer: ["runtime_read"],
};

const TOOL_CATEGORIES: Record<string, ToolCategory> = {
  // Runtime write tools
  start_configuration: "runtime_write",
  update_configuration: "runtime_write",
  save_configuration: "runtime_write",

  // Runtime read tools
  get_configuration: "runtime_read",
  get_set: "runtime_read",
  get_bom: "runtime_read",
  get_sales_bom: "runtime_read",
  get_manufacturing_bom: "runtime_read",
  get_custom_bom: "runtime_read",
  get_layout: "runtime_read",
};

export function getToolCategory(toolName: string): ToolCategory | undefined {
  return TOOL_CATEGORIES[toolName];
}

export function getRolePermissions(role: Role): ToolCategory[] {
  return ROLE_PERMISSIONS[role];
}

export function registerToolCategory(
  toolName: string,
  category: ToolCategory,
): void {
  TOOL_CATEGORIES[toolName] = category;
}
