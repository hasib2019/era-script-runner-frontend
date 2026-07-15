// Thin typed client for the ERA Script Runner backend.
//
// Phase 1: attaches the session JWT (set by the auth provider) to every request. In a later phase
// this moves behind the Next.js BFF so tokens never reach the browser (PLAN.md §3).

import type {
  AuthenticatedUser,
  CapabilityProbeResult,
  ConnectionResponse,
  ConnectionTestResult,
  CreateUserRequest,
  DatabaseDialect,
  LoginResponse,
  RegisterConnectionRequest,
  ScriptAnalysis,
  SystemStatus,
  UserResponse,
} from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5080";

let authToken: string | null = null;

/** Set (or clear) the bearer token attached to subsequent requests. */
export function setAuthToken(token: string | null) {
  authToken = token;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string>),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ApiError(`Cannot reach the API at ${API_BASE}. Is the backend running?`, 0);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  const body = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    const message =
      (body && (body.error || body.title)) || `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return body as T;
}

export const api = {
  health: () =>
    fetch(`${API_BASE}/health`, { cache: "no-store" }).then((r) => r.ok).catch(() => false),

  systemStatus: () => request<SystemStatus>("/api/system/status"),

  // --- auth ---
  login: (username: string, password: string, breakGlass = false) =>
    request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password, breakGlass }),
    }),

  me: () => request<AuthenticatedUser>("/api/auth/me"),

  // --- users ---
  listUsers: () => request<UserResponse[]>("/api/users"),
  createUser: (payload: CreateUserRequest) =>
    request<UserResponse>("/api/users", { method: "POST", body: JSON.stringify(payload) }),
  activateUser: (id: string) =>
    request<void>(`/api/users/${id}/activate`, { method: "POST" }),

  // --- validation ---
  analyze: (dialect: DatabaseDialect, script: string) =>
    request<ScriptAnalysis>("/api/validation/analyze", {
      method: "POST",
      body: JSON.stringify({ dialect, script }),
    }),

  // --- connections ---
  listConnections: () => request<ConnectionResponse[]>("/api/connections"),
  registerConnection: (payload: RegisterConnectionRequest) =>
    request<ConnectionResponse>("/api/connections", { method: "POST", body: JSON.stringify(payload) }),
  deleteConnection: (id: string) =>
    request<void>(`/api/connections/${id}`, { method: "DELETE" }),
  testConnection: (id: string) =>
    request<ConnectionTestResult>(`/api/connections/${id}/test`, { method: "POST" }),
  probeConnection: (id: string) =>
    request<CapabilityProbeResult>(`/api/connections/${id}/probe`, { method: "POST" }),
};
