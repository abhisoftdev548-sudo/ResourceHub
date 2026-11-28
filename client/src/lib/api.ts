import type { ApiFailure } from "./types";

const BASE = "/api";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Record<string, string[]>;

  constructor(status: number, body: ApiFailure["error"]) {
    super(body.message);
    this.status = status;
    this.code = body.code;
    this.details = body.details;
  }
}

let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
}

/**
 * Central API client. Uses relative URLs (safe behind the dev proxy and in
 * production same-origin deployments) and a bearer access token.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuth = false, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
  if (!skipAuth && accessToken) requestHeaders.set("Authorization", `Bearer ${accessToken}`);

  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...rest,
      headers: requestHeaders,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, { code: "NETWORK_ERROR", message: "Could not reach the server. Check your connection." });
  }

  if (response.status === 204) return undefined as T;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(response.status, { code: "BAD_RESPONSE", message: "Unexpected response from the server" });
  }

  if (!response.ok) {
    const failure = payload as ApiFailure;
    if (response.status === 401 && !skipAuth) onUnauthorized?.();
    throw new ApiError(response.status, failure.error ?? { code: "ERROR", message: "Request failed" });
  }

  return payload as T;
}

/** Attempts to refresh the session using the httpOnly refresh cookie. */
export async function refreshSession(): Promise<{ user: unknown; accessToken: string } | null> {
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) return null;
    const payload = await res.json();
    return payload.data;
  } catch {
    return null;
  }
}
