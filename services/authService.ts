
import { User, AuthResponse } from '../types';
import { CONFIG } from '../config';
import { api } from './api';

// Storage keys
const USERS_STORAGE_KEY = 'loan_officer_pro_users';
const CURRENT_USER_KEY = 'loan_officer_pro_session';

// Constants
const DEFAULT_MAX_REQUESTS = 360;

// Helper to simulate network delay for mock mode
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- MOCK DATABASE IMPLEMENTATION (Client-Side) ---
const getMockUsers = (): any[] => {
  const usersJson = localStorage.getItem(USERS_STORAGE_KEY);
  return usersJson ? JSON.parse(usersJson) : [];
};

const saveMockUsers = (users: any[]) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};
// --------------------------------------------------

const updateCurrentUserSession = (user: User) => {
    const sessionJson = localStorage.getItem(CURRENT_USER_KEY);
    if (sessionJson) {
        const session = JSON.parse(sessionJson);
        session.user = user;
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(session));
    }
}

// Check if we need to reset the counter (New Month) - Frontend Logic
const checkMonthlyReset = (user: User): User => {
    const now = new Date();
    const lastDate = new Date(user.lastRequestDate || user.createdAt);
    
    if (now.getMonth() !== lastDate.getMonth() || now.getFullYear() !== lastDate.getFullYear()) {
        return { ...user, requestCount: 0, lastRequestDate: now.toISOString() };
    }
    return user;
};

export const authService = {
  // Login
  async login(email: string, password: string): Promise<AuthResponse> {
    
    // === RAILWAY / REAL BACKEND MODE ===
    if (CONFIG.BACKEND.ENABLED) {
        // Expected Rails Route: POST /api/v1/login or /api/v1/users/sign_in
        const response = await api.post<AuthResponse>('/auth/login', { user: { email, password } });
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response));
        return response;
    }

    // === MOCK MODE ===
    await delay(800); 

    const users = getMockUsers();
    let user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

    if (!user) {
      throw new Error('Invalid email or password');
    }

    if (typeof user.requestCount === 'undefined') {
        user.requestCount = 0;
        user.maxRequests = DEFAULT_MAX_REQUESTS;
        user.lastRequestDate = new Date().toISOString();
        saveMockUsers(users.map(u => u.id === user.id ? user : u));
    }

    const updatedUser = checkMonthlyReset(user);
    if (updatedUser !== user) {
        user = updatedUser;
        saveMockUsers(users.map(u => u.id === user.id ? user : u));
    }

    const { password: _, ...safeUser } = user;
    const response: AuthResponse = { user: safeUser as User, token: 'mock-jwt-token-' + Date.now() };
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response));
    return response;
  },

  // Guest Login
  async loginAsGuest(): Promise<AuthResponse> {
    // Guest login is usually Dev-only, so we keep it mocked or specific to the backend config
    await delay(400); 
    const guestUser: User = {
      id: 'guest-dev-id',
      firstName: 'Guest',
      lastName: 'Developer',
      email: 'dev@loanofficer.pro',
      createdAt: new Date().toISOString(),
      requestCount: 145, 
      maxRequests: DEFAULT_MAX_REQUESTS,
      lastRequestDate: new Date().toISOString()
    };
    
    const response: AuthResponse = { user: guestUser, token: 'mock-guest-token-' + Date.now() };
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response));
    return response;
  },

  // Register
  async register(firstName: string, lastName: string, email: string, password: string): Promise<AuthResponse> {
    
    // === RAILWAY / REAL BACKEND MODE ===
    if (CONFIG.BACKEND.ENABLED) {
        // Expected Rails Route: POST /api/v1/signup
        const response = await api.post<AuthResponse>('/auth/signup', { 
            user: { first_name: firstName, last_name: lastName, email, password, password_confirmation: password } 
        });
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response));
        return response;
    }

    // === MOCK MODE ===
    await delay(800);
    const users = getMockUsers();
    
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('An account with this email already exists');
    }

    const newUser = {
      id: crypto.randomUUID(),
      firstName,
      lastName,
      email,
      password,
      createdAt: new Date().toISOString(),
      requestCount: 0,
      maxRequests: DEFAULT_MAX_REQUESTS,
      lastRequestDate: new Date().toISOString()
    };

    users.push(newUser);
    saveMockUsers(users);

    const { password: _, ...safeUser } = newUser;
    const response: AuthResponse = { user: safeUser as User, token: 'mock-jwt-token-' + Date.now() };
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response));
    return response;
  },

  // Logout
  logout(): void {
    localStorage.removeItem(CURRENT_USER_KEY);
    // In Rails mode, you might optionally call DELETE /logout to invalidate JWT on server blacklist
  },

  // Get Current User
  getCurrentUser(): User | null {
    const sessionJson = localStorage.getItem(CURRENT_USER_KEY);
    if (!sessionJson) return null;
    
    try {
      const session = JSON.parse(sessionJson);

      // In Backend Mode, we trust the session token until 401. 
      // We don't check local mock DB.
      if (CONFIG.BACKEND.ENABLED) {
          return session.user;
      }

      // Mock Mode Refresh logic
      if (session.user.id !== 'guest-dev-id') {
          const users = getMockUsers();
          const freshUser = users.find(u => u.id === session.user.id);
          if (freshUser) {
              const resetUser = checkMonthlyReset(freshUser);
              if (resetUser !== freshUser) {
                  saveMockUsers(users.map(u => u.id === resetUser.id ? resetUser : u));
                  updateCurrentUserSession(resetUser);
                  return resetUser;
              }
              const { password: _, ...safeFreshUser } = freshUser;
              return safeFreshUser;
          }
      }
      return session.user;
    } catch {
      return null;
    }
  },

  // Rate Limiting Logic
  checkAndIncrementUsage(): boolean {
      // === RAILWAY / REAL BACKEND MODE ===
      if (CONFIG.BACKEND.ENABLED) {
          // In a real backend, the server returns 429 Too Many Requests.
          // The frontend should optimistic update or just rely on the API response.
          // For now, we assume true and let the API fail if quota exceeded.
          return true; 
      }

      // === MOCK MODE ===
      const sessionJson = localStorage.getItem(CURRENT_USER_KEY);
      if (!sessionJson) return false;

      const session = JSON.parse(sessionJson);
      let currentUser = session.user;

      if (currentUser.id === 'guest-dev-id') {
         if (currentUser.requestCount >= currentUser.maxRequests) return false;
         currentUser.requestCount++;
         currentUser.lastRequestDate = new Date().toISOString();
         updateCurrentUserSession(currentUser);
         return true;
      }

      const users = getMockUsers();
      const dbUserIndex = users.findIndex(u => u.id === currentUser.id);
      
      if (dbUserIndex === -1) return false;

      let dbUser = users[dbUserIndex];
      dbUser = checkMonthlyReset(dbUser);

      if (dbUser.requestCount >= dbUser.maxRequests) {
          updateCurrentUserSession(dbUser);
          saveMockUsers(users.map(u => u.id === dbUser.id ? dbUser : u));
          return false;
      }

      dbUser.requestCount++;
      dbUser.lastRequestDate = new Date().toISOString();

      users[dbUserIndex] = dbUser;
      saveMockUsers(users);
      
      const { password: _, ...safeUser } = dbUser;
      updateCurrentUserSession(safeUser);

      return true;
  }
};
