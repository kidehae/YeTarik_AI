export const BACKEND_URL = import.meta.env["VITE_BACKEND_URL"] as string;

export const TOKEN_KEY = "yetarik_access_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

export type ApiUser = {
  id?: string;
  email: string;
  fullName?: string;
  name?: string;
};

export type Source = {
  document: string;
  page: number | string;
  similarity: number;
};

export type ChatThread = {
  id: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  createdAt?: string;
  streaming?: boolean;
  error?: boolean;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError("Network error — please check your connection and try again.", 0);
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && "message" in data
        ? String((data as { message: unknown }).message)
        : typeof data === "string" && data
          ? data
          : `Request failed (${res.status})`) || `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

/** Some backends nest the payload; normalize common shapes. */
function unwrap<T>(value: unknown, key: string): T {
  if (value && typeof value === "object" && key in (value as Record<string, unknown>)) {
    return (value as Record<string, T>)[key] as T;
  }
  return value as T;
}

export const api = {
  signup: (body: { email: string; password: string; fullName: string }) =>
    request<{ accessToken?: string; user?: ApiUser }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ accessToken: string; user?: ApiUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  me: async () => {
    const data = await request<unknown>("/auth/me");
    return unwrap<ApiUser>(data, "user");
  },

  listChats: async () => {
    const data = await request<unknown>("/chats");
    const list = unwrap<ChatThread[]>(data, "chats");
    return Array.isArray(list) ? list : [];
  },

  createChat: async (title = "New Conversation") => {
    const data = await request<unknown>("/chats", {
      method: "POST",
      body: JSON.stringify({ title }),
    });
    return unwrap<ChatThread>(data, "chat");
  },

  renameChat: (id: string, title: string) =>
    request<unknown>(`/chats/${id}`, { method: "PATCH", body: JSON.stringify({ title }) }),

  deleteChat: (id: string) => request<unknown>(`/chats/${id}`, { method: "DELETE" }),

  listMessages: async (chatId: string) => {
    const data = await request<unknown>(`/chats/${chatId}/messages`);
    const list = unwrap<ChatMessage[]>(data, "messages");
    return Array.isArray(list) ? list : [];
  },
};

export type StreamHandlers = {
  onToken: (chunk: string) => void;
  onSources: (sources: Source[]) => void;
};

export async function streamAnswer(
  chatId: string,
  question: string,
  handlers: StreamHandlers,
  signal?: AbortSignal,
) {
  const token = getToken();
  const res = await fetch(
    `${BACKEND_URL}/rag/chats/${chatId}/stream?question=${encodeURIComponent(question)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "text/event-stream",
      },
      ...(signal ? { signal } : {}),
    },
  );

  if (!res.ok || !res.body) {
    throw new ApiError(`Streaming failed (${res.status})`, res.status);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const evt = JSON.parse(payload) as {
          type?: string;
          content?: string;
          sources?: Source[];
        };
        if (evt.type === "token" && typeof evt.content === "string") {
          handlers.onToken(evt.content);
        } else if (evt.type === "sources" && Array.isArray(evt.sources)) {
          handlers.onSources(evt.sources);
        }
      } catch {
        /* ignore malformed frames */
      }
    }
  }
}
