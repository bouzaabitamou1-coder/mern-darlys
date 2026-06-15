const API_BASE = import.meta.env.VITE_API_URL || "/api";

const TOKEN_KEY = "darlys_auth_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

type ApiResult<T> = { data: T | null; error: { message: string } | null };

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { data: null, error: { message: body.error || res.statusText } };
    }
    return { data: body as T, error: null };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Network error";
    return { data: null, error: { message } };
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),

  // Auth
  login: (email: string, password: string) =>
    api.post<{ token: string; session: { access_token: string; user: { id: string; email: string } } }>(
      "/auth/login",
      { email, password },
    ),
  logout: () => api.post("/auth/logout"),
  me: () =>
    api.get<{
      user: { id: string; email: string };
      session: { access_token: string; user: { id: string; email: string } };
      isAdmin: boolean;
      roles: string[];
    }>("/auth/me"),
  bootstrap: (body: { email: string; password: string; displayName?: string }) =>
    api.post<{ token: string; session: { access_token: string; user: { id: string; email: string } } }>(
      "/auth/bootstrap",
      body,
    ),
  getTenant: (slug: string) => api.get<Record<string, unknown>>(`/tenants/public/${slug}`),

  // Rooms
  listRooms: (params?: { tenant_id?: string; is_available?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.tenant_id) q.set("tenant_id", params.tenant_id);
    if (params?.is_available) q.set("is_available", "true");
    const qs = q.toString();
    return api.get<Record<string, unknown>[]>(`/rooms${qs ? `?${qs}` : ""}`);
  },
  getRoom: (idOrSlug: string) => api.get<Record<string, unknown>>(`/rooms/${idOrSlug}`),
  updateRoom: (id: string, body: Record<string, unknown>) =>
    api.patch(`/rooms/${id}`, body),
  getUnavailableRanges: (roomId: string) =>
    api.get<{ check_in: string; check_out: string }[]>(`/rooms/${roomId}/unavailable-ranges`),

  // Availability
  checkAvailability: (body: { roomId: string; checkIn: string; checkOut: string; sessionId?: string }) =>
    api.post<{ available: boolean; reason: string | null; lockExpiresAt: string | null; inventory?: number }>(
      "/availability/check",
      body,
    ),
  createLock: (body: Record<string, unknown>) => api.post("/availability/locks", body),
  deleteLock: (sessionId: string) => api.delete(`/availability/locks/${sessionId}`),

  // Bookings
  getBooking: (id: string) => api.get<Record<string, unknown>>(`/bookings/${id}`),
  listBookings: () => api.get<Record<string, unknown>[]>("/bookings"),
  createBooking: (body: Record<string, unknown>) => api.post("/bookings", body),
  updateBooking: (id: string, body: Record<string, unknown>) =>
    api.patch(`/bookings/${id}`, body),
  deleteBooking: (id: string) => api.delete(`/bookings/${id}`),
  processRefund: (id: string) => api.post(`/bookings/${id}/refund`, {}),
  createCheckout: (body: Record<string, unknown>) =>
    api.post<{ url: string }>("/bookings/checkout", body),

  // Transport
  listTransport: () => api.get<Record<string, unknown>[]>("/transport"),
  createTransport: (body: Record<string, unknown>) => api.post("/transport", body),
  updateTransport: (id: string, body: Record<string, unknown>) =>
    api.patch(`/transport/${id}`, body),
  deleteTransport: (id: string) => api.delete(`/transport/${id}`),

  // Contact Messages
  listMessages: () => api.get<Record<string, unknown>[]>("/contact"),
  createMessage: (body: Record<string, unknown>) => api.post("/contact", body),
  markMessageRead: (id: string) => api.patch(`/contact/${id}`, { is_read: true }),

  // Surveys
  listSurveys: () => api.get<Record<string, unknown>[]>("/surveys"),
  listSurveysAdmin: () => api.get<Record<string, unknown>[]>("/surveys"),
  createSurvey: (body: Record<string, unknown>) => api.post("/surveys", body),
  // Payment Events
  listPaymentEvents: () => api.get<Record<string, unknown>[]>("/payments"),
  uploadSurveyPhoto: async (file: File) => {
    const form = new FormData();
    form.append("photo", file);
    const token = getToken();
    const res = await fetch(`${API_BASE}/upload/survey-photo`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    const base = API_BASE.replace(/\/api$/, "");
    return `${base}${data.publicUrl}`;
  },

  // Concierge
  conciergeChat: (body: { messages: { role: string; content: string }[]; lang: string; tenantSlug: string }) =>
    api.post<{ reply: string }>("/concierge", body),
};

/** Drop-in helpers matching common Supabase `{ data, error }` patterns */
export async function apiSingle<T>(promise: Promise<ApiResult<T>>): Promise<{ data: T | null; error: { message: string } | null }> {
  return promise;
}

export async function apiList<T>(promise: Promise<ApiResult<T[]>>): Promise<{ data: T[] | null; error: { message: string } | null }> {
  return promise;
}
