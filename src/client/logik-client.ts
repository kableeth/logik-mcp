import {
  LogikApiError,
  type StartConfigurationRequest,
  type UpdateConfigurationRequest,
  type ConfigurationResponse,
  type BomResponse,
  type SetResponse,
  type LayoutResponse,
} from "../types/logik.js";

export type BomType = "sales" | "manufacturing" | "custom";

const RUNTIME_CONTENT_TYPE_V2 = "application/vnd.logik.cfg-v2+json";
const DEFAULT_TIMEOUT_MS = 10_000;

export class LogikClient {
  private readonly baseUrl: string;
  private readonly runtimeToken: string;
  private readonly runtimeOrigin: string;
  private readonly adminToken: string;

  constructor(options: {
    tenant: string;
    sector: string;
    runtimeToken: string;
    runtimeOrigin: string;
    adminToken: string;
  }) {
    this.baseUrl = `https://${options.tenant}.${options.sector}.logik.io/api`;
    this.runtimeToken = options.runtimeToken;
    this.runtimeOrigin = options.runtimeOrigin;
    this.adminToken = options.adminToken;
  }

  // --- Runtime API Methods ---

  async startConfiguration(
    blueprint: string,
    body: StartConfigurationRequest = {},
  ): Promise<ConfigurationResponse> {
    return this.runtimeRequest<ConfigurationResponse>(
      "POST",
      `/${blueprint}/configuration`,
      body,
    );
  }

  async getConfiguration(
    blueprint: string,
    uuid: string,
  ): Promise<ConfigurationResponse> {
    return this.runtimeRequest<ConfigurationResponse>(
      "GET",
      `/${blueprint}/configuration/${uuid}`,
    );
  }

  async updateConfiguration(
    blueprint: string,
    uuid: string,
    body: UpdateConfigurationRequest,
  ): Promise<ConfigurationResponse> {
    return this.runtimeRequest<ConfigurationResponse>(
      "PATCH",
      `/${blueprint}/configuration/${uuid}`,
      body,
    );
  }

  async saveConfiguration(
    blueprint: string,
    uuid: string,
  ): Promise<ConfigurationResponse> {
    return this.runtimeRequest<ConfigurationResponse>(
      "PATCH",
      `/${blueprint}/configuration/${uuid}?save=true`,
      { fields: [] },
    );
  }

  async getSet(
    blueprint: string,
    uuid: string,
    setVariableName: string,
  ): Promise<SetResponse> {
    return this.runtimeRequest<SetResponse>(
      "GET",
      `/${blueprint}/configuration/${uuid}/sets/${setVariableName}`,
    );
  }

  async getBom(
    blueprint: string,
    uuid: string,
    type?: BomType,
  ): Promise<BomResponse> {
    const query = type ? `?type=${type}` : "";
    return this.runtimeRequest<BomResponse>(
      "GET",
      `/${blueprint}/configuration/${uuid}/bom${query}`,
    );
  }

  async getLayout(blueprint: string): Promise<LayoutResponse> {
    return this.runtimeRequest<LayoutResponse>(
      "GET",
      `/layout/${blueprint}`,
    );
  }

  /** Returns true when the minimum credentials have been provided. */
  get isConfigured(): boolean {
    return !!(this.runtimeToken && this.runtimeOrigin && this.baseUrl !== "https://..logik.io/api");
  }

  // --- Health Check ---

  async healthCheck(): Promise<boolean> {
    if (!this.isConfigured) return false;
    try {
      const response = await fetch(this.baseUrl, {
        method: "GET",
        headers: this.runtimeHeaders(),
        signal: AbortSignal.timeout(5_000),
      });
      return response.ok || response.status === 404;
    } catch {
      return false;
    }
  }

  // --- Internal Helpers ---

  private runtimeHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.runtimeToken}`,
      Origin: this.runtimeOrigin,
      "Content-Type": RUNTIME_CONTENT_TYPE_V2,
      Accept: RUNTIME_CONTENT_TYPE_V2,
    };
  }

  private async runtimeRequest<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const options: RequestInit = {
      method,
      headers: this.runtimeHeaders(),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    };

    if (body && method !== "GET") {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      let responseBody: unknown;
      try {
        responseBody = await response.json();
      } catch {
        responseBody = await response.text().catch(() => undefined);
      }
      throw new LogikApiError(
        response.status,
        response.statusText,
        `${method} ${path}`,
        responseBody,
      );
    }

    return (await response.json()) as T;
  }
}
