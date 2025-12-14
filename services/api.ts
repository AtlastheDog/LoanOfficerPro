import { BACKEND_API_URL, CONFIG } from "../config";

const getHeaders = (): HeadersInit => {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const session = localStorage.getItem("loan_officer_pro_session");
  if (session) {
    try {
      const { token } = JSON.parse(session);
      if (token && !token.startsWith("mock-")) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    } catch {
      // ignore invalid session
    }
  }

  return headers;
};

const buildUrl = (endpoint: string) => {
  // Expect endpoints like "/auth/login" or "/properties/search?..."
  const safeEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  // If backend disabled, you can still let callers use mock flows,
  // but api client should be used only in backend mode.
  return `${BACKEND_API_URL}${safeEndpoint}`;
};

export const api = {
  get: async <T>(endpoint: string): Promise<T> => {
    const res = await fetch(buildUrl(endpoint), {
      method: "GET",
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  post: async <T>(endpoint: string, body: any): Promise<T> => {
    const res = await fetch(buildUrl(endpoint), {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(body),
    });
    return handleResponse(res);
  },

  put: async <T>(endpoint: string, body: any): Promise<T> => {
    const res = await fetch(buildUrl(endpoint), {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(body),
    });
    return handleResponse(res);
  },

  delete: async <T>(endpoint: string): Promise<T> => {
    const res = await fetch(buildUrl(endpoint), {
      method: "DELETE",
      headers: getHeaders(),
    });
    return handleResponse(res);
  },
};

const handleResponse = async (response: Response) => {
  if (!response.ok) {
    let errorMessage = response.statusText;
    try {
      const errorBody = await response.json();
      // supports either {error:"..."} or {error:{message:"..."}}
      errorMessage =
        errorBody?.error?.message ||
        errorBody?.error ||
        errorBody?.message ||
        errorMessage;
    } catch {
      // ignore
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) return null as any;
  return response.json();
};
