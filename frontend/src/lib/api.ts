const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const refreshToken = localStorage.getItem("instapilot_refresh_token");
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as TokenPair;
        localStorage.setItem("instapilot_access_token", data.access_token);
        localStorage.setItem("instapilot_refresh_token", data.refresh_token);
        return data.access_token;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { workspaceId?: string; accessToken?: string } = {}
): Promise<T> {
  const { workspaceId, accessToken, headers, ...rest } = options;
  const buildHeaders = (token?: string) => {
    const merged = new Headers(headers);
    merged.set("Content-Type", "application/json");
    if (token) {
      merged.set("Authorization", `Bearer ${token}`);
    }
    if (workspaceId) {
      merged.set("X-Workspace-Id", workspaceId);
    }
    return merged;
  };

  let response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: buildHeaders(accessToken),
  });

  if (response.status === 401 && accessToken && path !== "/auth/refresh") {
    const freshToken = await refreshAccessToken();
    if (freshToken) {
      response = await fetch(`${API_BASE}${path}`, {
        ...rest,
        headers: buildHeaders(freshToken),
      });
    }
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: response.statusText }));
    const msg =
      typeof err.detail === "string"
        ? err.detail
        : Array.isArray(err.detail)
          ? err.detail.map((d: { msg?: string }) => d.msg || "").filter(Boolean).join(", ") || "Validation error"
          : JSON.stringify(err.detail || "API request failed");
    throw new Error(msg);
  }
  return (await response.json()) as T;
}
