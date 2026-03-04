// --- Runtime API Types ---

export interface StartConfigurationRequest {
  sessionContext?: Record<string, unknown>;
  partnerData?: Record<string, unknown>;
  quote?: Record<string, unknown>;
  fields?: FieldInput[];
}

export interface FieldInput {
  variableName: string;
  value: unknown;
}

export interface UpdateConfigurationRequest {
  fields: FieldInput[];
}

export interface ConfigurationResponse {
  uuid: string;
  completed: boolean;
  valid: boolean;
  fields: ConfigurationField[];
  products?: unknown[];
  sets?: unknown[];
  relatedChanges?: unknown[];
  [key: string]: unknown;
}

export interface ConfigurationField {
  variableName: string;
  value: unknown;
  type: string;
  label?: string;
  readOnly?: boolean;
  required?: boolean;
  visible?: boolean;
  valid?: boolean;
  message?: string;
  [key: string]: unknown;
}

export interface BomResponse {
  bomItems: BomItem[];
  [key: string]: unknown;
}

export interface BomItem {
  partNumber?: string;
  description?: string;
  quantity?: number;
  price?: number;
  extendedPrice?: number;
  [key: string]: unknown;
}

export interface SetResponse {
  variableName: string;
  items: unknown[];
  [key: string]: unknown;
}

export interface LayoutResponse {
  sections: unknown[];
  [key: string]: unknown;
}

// --- Error Types ---

export class LogikApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly endpoint: string,
    public readonly responseBody?: unknown,
  ) {
    super(`Logik API error (${status}) at ${endpoint}: ${message}`);
    this.name = "LogikApiError";
  }
}
