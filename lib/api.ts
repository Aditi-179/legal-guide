const API_BASE_URL = "/api";
const TOKEN_KEY = "legalguide_token";
const USER_KEY = "legalguide_user";

export type Scheme = {
  scheme_name: string;
  short_description: string;
  official_link: string;
  eligibility?: string;
  benefits?: string;
};

export function getToken() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(TOKEN_KEY) ?? "";
}

export function storeSession(token: string, user: { name: string; email?: string }) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

export function getStoredUser() {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { name: string; email?: string };
  } catch {
    return null;
  }
}

export function clearSession() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && !(init?.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  
  const token = getToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function* queryAssistantStream(question: string, history: any[] = [], contextText?: string) {
  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ message: question, history, contextText }),
  });

  if (!response.ok) throw new Error("Stream failed");

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  if (!reader) return;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    yield decoder.decode(value, { stream: true });
  }
}

export async function generateDraft(payload: Record<string, any>) {
  return request<{ content: string }>("/draft", {
    method: "POST",
    body: JSON.stringify({ 
      draftType: payload.draft_type || "Legal Representation", 
      inputs: payload 
    }),
  });
}

export async function searchSchemes(query: string) {
  const data = await request<{ results: any[] }>(`/schemes?q=${encodeURIComponent(query)}`);
  return {
    search_query: query,
    schemes: data.results.map(r => ({
      scheme_name: r.title,
      short_description: r.description.split("\n\nEligibility:")[0],
      official_link: r.url,
      eligibility: r.description.split("Eligibility: ")[1]?.split("\nBenefits:")[0] || "Check official portal",
      benefits: r.description.split("Benefits: ")[1] || "Check official portal",
    }))
  };
}

// Placeholder for missing routes
export async function loginUser(payload: any) {
  // Mock login for now
  return { access_token: "mock-token", user: { name: "Demo User", email: payload.email } };
}

export async function registerUser(payload: any) {
  return { status: "ok" };
}

export async function fetchHistory() {
  return [];
}

export async function fetchMapping(code: string) {
  return request<{
    ipc_section: string;
    bns_section: string;
    title: string;
    summary: string;
    notes: string;
  }>(`/v1/map?code=${encodeURIComponent(code)}`).catch(() => null);
}

export async function explainDocument(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return request<{ filename: string; explanation: string; highlights: string[] }>("/v1/upload", {
    method: "POST",
    body: formData,
  });
}

export async function chatWithAI(query: string, history: any[] = []) {
  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: query, history }),
  });
  const data = await response.json();
  return {
    answer: data.answer || "",
    contexts: [] // Simplified for now
  };
}
