
import { CONFIG } from '../config';

/**
 * Standard API Client for Rails Backend
 * Automatically handles Content-Type and Authorization headers.
 */

const getHeaders = (): HeadersInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  const session = localStorage.getItem('loan_officer_pro_session');
  if (session) {
    try {
      const { token } = JSON.parse(session);
      if (token && !token.startsWith('mock-')) {
        // Standard Rails Devise-JWT format
        headers['Authorization'] = `Bearer ${token}`;
      }
    } catch (e) {
      // Ignore invalid session
    }
  }

  return headers;
};

export const api = {
  get: async <T>(endpoint: string): Promise<T> => {
    const res = await fetch(`${CONFIG.BACKEND.API_URL}${endpoint}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  post: async <T>(endpoint: string, body: any): Promise<T> => {
    const res = await fetch(`${CONFIG.BACKEND.API_URL}${endpoint}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(body),
    });
    return handleResponse(res);
  },

  put: async <T>(endpoint: string, body: any): Promise<T> => {
    const res = await fetch(`${CONFIG.BACKEND.API_URL}${endpoint}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(body),
    });
    return handleResponse(res);
  },

  delete: async <T>(endpoint: string): Promise<T> => {
    const res = await fetch(`${CONFIG.BACKEND.API_URL}${endpoint}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(res);
  }
};

const handleResponse = async (response: Response) => {
  if (!response.ok) {
    let errorMessage = response.statusText;
    try {
      const errorBody = await response.json();
      errorMessage = errorBody.error || errorBody.message || errorMessage;
    } catch {
      // use statusText
    }
    throw new Error(errorMessage);
  }
  
  // Handle 204 No Content
  if (response.status === 204) {
    return null;
  }

  return response.json();
};
