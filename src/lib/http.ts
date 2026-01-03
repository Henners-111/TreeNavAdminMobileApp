import { API_BASE_URL } from "@/src/config";

export class ApiError extends Error {
  status: number;
  body?: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

function joinUrl(base: string, path: string) {
  const b = base.replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}

export async function apiRequest<T>(
  path: string,
  opts: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    token?: string | null;
    baseUrl?: string;
    headers?: Record<string, string>;
    body?: any;
  } = {}
): Promise<T> {
  const url = joinUrl(opts.baseUrl ?? API_BASE_URL, path);
  const method = opts.method ?? "GET";

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(opts.headers ?? {}),
  };

  let body: any = undefined;
  if (opts.body !== undefined) {
    // If sending multipart FormData, do NOT set Content-Type manually
    // (fetch will add the proper boundary).
    const isFormData = typeof FormData !== "undefined" && opts.body instanceof FormData;
    if (isFormData) {
      body = opts.body;
    } else {
      headers["Content-Type"] = headers["Content-Type"] ?? "application/json";
      body = headers["Content-Type"] === "application/json" ? JSON.stringify(opts.body) : opts.body;
    }
  }

  if (opts.token) {
    headers.Authorization = `Bearer ${opts.token}`;
  }

  const res = await fetch(url, { method, headers, body });

  const contentType = res.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const parsed = isJson ? await res.json().catch(() => null) : await res.text().catch(() => null);

  if (!res.ok) {
    const message =
      (typeof parsed === "object" && parsed && "detail" in (parsed as any) && (parsed as any).detail) ||
      `Request failed (${res.status})`;
    throw new ApiError(String(message), res.status, parsed);
  }

  return parsed as T;
}


