export type ApiValidationErrors = Record<string, string[]>;

export type ApiEnvelope<T> =
  | {
      success: true;
      data?: T;
      message?: string;
    }
  | {
      success: false;
      error: string;
      errors?: ApiValidationErrors;
    };

export class ApiError extends Error {
  readonly status: number;
  readonly errors?: ApiValidationErrors;

  constructor(
    message: string,
    status: number,
    errors?: ApiValidationErrors,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export interface ApiBaseUrlOptions {
  server: boolean;
  internalUrl?: string;
  publicUrl?: string;
  siteUrl?: string;
  vercel?: boolean;
  vercelUrl?: string;
  port?: string;
}

export function resolveApiBaseUrl({
  server,
  internalUrl,
  publicUrl,
  siteUrl,
  vercel = false,
  vercelUrl,
  port,
}: ApiBaseUrlOptions): string {
  const localUrl = port ? `http://127.0.0.1:${port}` : undefined;
  const deploymentUrl = vercelUrl ? `https://${vercelUrl}` : undefined;
  const selected = server
    ? (vercel ? undefined : internalUrl || localUrl) || publicUrl || (vercel ? siteUrl : undefined) || deploymentUrl
    : publicUrl || deploymentUrl;
  return selected?.replace(/\/+$/, "") ?? "";
}

export interface ApiClientOptions {
  baseUrl?: string;
  fetcher?: typeof fetch;
}

export type ApiRequestOptions = Omit<RequestInit, "body" | "method">;

type JsonBody = Record<string, unknown> | unknown[];
type RequestBody = BodyInit | JsonBody | null | undefined;

function defaultBaseUrl(): string {
  const server = typeof window === "undefined";
  return resolveApiBaseUrl({
    server,
    internalUrl: process.env.NEXT_INTERNAL_URL,
    publicUrl: process.env.NEXT_PUBLIC_API_URL,
    siteUrl: server ? process.env.NEXT_PUBLIC_SITE_URL : undefined,
    vercel: process.env.VERCEL === "1",
    vercelUrl: process.env.VERCEL_URL,
    port: process.env.PORT,
  });
}

function joinUrl(baseUrl: string, path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

function isJsonBody(body: RequestBody): body is JsonBody {
  if (body === null || body === undefined) {
    return false;
  }

  if (typeof FormData !== "undefined" && body instanceof FormData) {
    return false;
  }
  if (typeof Blob !== "undefined" && body instanceof Blob) {
    return false;
  }
  if (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) {
    return false;
  }
  if (typeof ArrayBuffer !== "undefined" && body instanceof ArrayBuffer) {
    return false;
  }
  if (ArrayBuffer.isView(body)) {
    return false;
  }
  if (typeof ReadableStream !== "undefined" && body instanceof ReadableStream) {
    return false;
  }

  return typeof body === "object";
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function createApiClient({
  baseUrl = defaultBaseUrl(),
  fetcher = fetch,
}: ApiClientOptions = {}) {
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");

  async function request<T>(
    method: string,
    path: string,
    body?: RequestBody,
    options: ApiRequestOptions = {},
  ): Promise<T> {
    const upperMethod = method.toUpperCase();

    try {
      const headers = new Headers(options.headers);
      headers.set("Accept", "application/json");

      let requestBody = body as BodyInit | null | undefined;
      if (isJsonBody(body)) {
        headers.set("Content-Type", "application/json");
        requestBody = JSON.stringify(body);
      }

      const response = await fetcher(joinUrl(normalizedBaseUrl, path), {
        ...options,
        method: upperMethod,
        credentials: options.credentials ?? "same-origin",
        headers,
        body: requestBody,
      });
      const payload = await parseResponseBody(response);

      if (!response.ok) {
        const failure =
          payload && typeof payload === "object"
            ? (payload as Partial<Extract<ApiEnvelope<never>, { success: false }>>)
            : undefined;
        throw new ApiError(
          failure?.error || "Request failed.",
          response.status,
          failure?.errors,
        );
      }

      if (
        payload &&
        typeof payload === "object" &&
        "success" in payload &&
        (payload as { success?: boolean }).success === true
      ) {
        return (payload as Extract<ApiEnvelope<T>, { success: true }>).data as T;
      }

      return payload as T;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      throw new ApiError("Unable to reach the server.", 0);
    }
  }

  return {
    request,
    get: <T>(path: string, options?: ApiRequestOptions) =>
      request<T>("GET", path, undefined, options),
    post: <T>(
      path: string,
      body?: RequestBody,
      options?: ApiRequestOptions,
    ) => request<T>("POST", path, body, options),
    put: <T>(
      path: string,
      body?: RequestBody,
      options?: ApiRequestOptions,
    ) => request<T>("PUT", path, body, options),
    patch: <T>(
      path: string,
      body?: RequestBody,
      options?: ApiRequestOptions,
    ) => request<T>("PATCH", path, body, options),
    delete: <T>(path: string, options?: ApiRequestOptions) =>
      request<T>("DELETE", path, undefined, options),
  };
}

export const apiClient = createApiClient();
