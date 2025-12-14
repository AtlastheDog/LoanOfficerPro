import { User, AuthResponse } from "../types";
import { CONFIG } from "../config";
import { api } from "./api";

// Storage keys
const USERS_STORAGE_KEY = "loan_officer_pro_users";
const CURRENT_USER_KEY = "loan_officer_pro_session";

// Constants
const DEFAULT_MAX_REQUESTS = 360;

// Helper to simulate network delay for mock mode
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// --- MOCK DATABASE IMPLEMENTATION (Client-Side) ---
const getMockUsers = (): any[] => {
  const usersJson = localStorage.getItem(USERS_STORAGE_KEY);
  return usersJson ? JSON.parse(usersJson) : [];
};

const saveMockUsers = (users: any[]) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};

const updateCurrentUserSession = (user: User) => {
  const sessionJson = localStorage.getItem(CURRENT_USER_KEY);
  if (!sessionJson) return;

  try {
    const session = JSON.parse(sessionJson);
    session.user = user;
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
};

// Check if we need to reset the counter (New Month) - Frontend Logic (Mock mode only)
const checkMonthlyReset = (user: User): User => {
  const now = new Date();
  const lastDate = new Date((user as any).lastRequestDate || (user as any).createdAt);

  if (now.getMonth() !== lastDate.getMonth() || now.getFullYear() !== lastDate.getFullYear()) {
    return { ...(user as any), requestCount: 0, lastRequestDate: now.toISOString() };
  }
  return user;
};

const saveSession = (auth: AuthResponse) => {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(auth));
};

const readSession = (): AuthResponse | null => {
  const raw = localStorage.getItem(CURRENT_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthResponse;
  } catch {
    return null;
  }
};

export const authService = {
  // -------------------
  // Rails / Backend mode
  // -------------------

  async login(email: string, password: string): Promise<AuthResponse> {
    if (CONFIG.BACKEND.ENABLED) {
      // Matches SessionsController#create (flat params)
      const response = await api.post<AuthResponse>("/auth/login", {
        email,
        password,
      });

      saveSession(response);
      return response;
    }

    // --- MOCK MODE ---
    await delay(800);

    const users = getMockUsers();
    let user = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (!user) throw new Error("Invalid email or password");

    if (typeof user.requestCount === "undefined") {
      user.requestCount = 0;
      user.maxRequests = DEFAULT_MAX_REQUESTS;
      user.lastRequestDate = new Date().toISOString();
      saveMockUsers(users.map((u) => (u.id === user.id ? user : u)));
    }

    const updatedUser = checkMonthlyReset(user);
    if (updatedUser !== user) {
      user = updatedUser;
      saveMockUsers(users.map((u) => (u.id === user.id ? user : u)));
    }

    const { password: _pw, ...safeUser } = user;
    const auth: AuthResponse = { user: safeUser as User, token: "mock-jwt-token-" + Date.now() };
    saveSession(auth);
    return auth;
  },

  async register(
    firstName: string,
    lastName: string,
    email: string,
    password: string
  ): Promise<AuthResponse> {
    if (CONFIG.BACKEND.ENABLED) {
      // Matches RegistrationsController#create (requires { user: { ... } })
      // IMPORTANT: Send names now so the backend can persist them (ensure strong params permit).
      const response = await api.post<AuthResponse>("/auth/signup", {
        user: {
          first_name: firstName,
          last_name: lastName,
          email,
          password,
          // NOTE: Ideally pass confirmPassword separately from the UI.
          // For now, keep existing behavior to avoid regressions.
          password_confirmation: password,
        },
      });

      saveSession(response);
      return response;
    }

    // --- MOCK MODE ---
    await delay(800);

    const users = getMockUsers();

    if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error("An account with this email already exists");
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
      lastRequestDate: new Date().toISOString(),
    };

    users.push(newUser);
    saveMockUsers(users);

    const { password: _pw, ...safeUser } = newUser;
    const auth: AuthResponse = { user: safeUser as User, token: "mock-jwt-token-" + Date.now() };
    saveSession(auth);
    return auth;
  },

  async me(): Promise<User | null> {
    if (!CONFIG.BACKEND.ENABLED) return this.getCurrentUser();

    try {
      const res = await api.get<{ user: User }>("/auth/me");
      const session = readSession();
      if (session?.token) saveSession({ token: session.token, user: res.user });
      return res.user;
    } catch {
      // Token invalid/expired/etc.
      localStorage.removeItem(CURRENT_USER_KEY);
      localStorage.removeItem("loan_officer_pro_session");
      return null;
    }
  },

  async logout(): Promise<void> {
    // Always clear client session
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem("loan_officer_pro_session");

    // Optional: call backend logout endpoint (no-op for stateless JWT unless denylist later)
    if (CONFIG.BACKEND.ENABLED) {
      try {
        await api.delete("/auth/logout");
      } catch {
        // ignore
      }
    }
  },

  getCurrentUser(): User | null {
    const session = readSession();
    if (!session?.user) return null;

    if (CONFIG.BACKEND.ENABLED) {
      // Trust cached session user; refresh via authService.me() when needed
      return session.user;
    }

    // --- MOCK MODE refresh logic ---
    const user = session.user as any;
    if (user.id !== "guest-dev-id") {
      const users = getMockUsers();
      const freshUser = users.find((u) => u.id === user.id);
      if (freshUser) {
        const resetUser = checkMonthlyReset(freshUser);
        if (resetUser !== freshUser) {
          saveMockUsers(users.map((u) => (u.id === resetUser.id ? resetUser : u)));
          updateCurrentUserSession(resetUser);
          return resetUser;
        }
        const { password: _pw, ...safeFreshUser } = freshUser;
        return safeFreshUser as User;
      }
    }

    return session.user;
  },

  // Guest Login (dev-only / mock-only)
  async loginAsGuest(): Promise<AuthResponse> {
    await delay(400);

    const guestUser: User = {
      id: "guest-dev-id",
      firstName: "Guest",
      lastName: "Developer",
      email: "dev@loanofficer.pro",
      createdAt: new Date().toISOString(),
      requestCount: 145,
      maxRequests: DEFAULT_MAX_REQUESTS,
      lastRequestDate: new Date().toISOString(),
    } as any;

    const auth: AuthResponse = { user: guestUser, token: "mock-guest-token-" + Date.now() };
    saveSession(auth);
    return auth;
  },

  // Rate limiting logic (keep as-is: backend mode relies on server; mock mode uses localStorage)
  checkAndIncrementUsage(): boolean {
    if (CONFIG.BACKEND.ENABLED) return true;

    const session = readSession();
    if (!session?.user) return false;

    let currentUser: any = session.user;

    if (currentUser.id === "guest-dev-id") {
      if (currentUser.requestCount >= currentUser.maxRequests) return false;
      currentUser.requestCount++;
      currentUser.lastRequestDate = new Date().toISOString();
      updateCurrentUserSession(currentUser);
      return true;
    }

    const users = getMockUsers();
    const dbUserIndex = users.findIndex((u) => u.id === currentUser.id);
    if (dbUserIndex === -1) return false;

    let dbUser = users[dbUserIndex];
    dbUser = checkMonthlyReset(dbUser);

    if (dbUser.requestCount >= dbUser.maxRequests) {
      updateCurrentUserSession(dbUser);
      saveMockUsers(users.map((u) => (u.id === dbUser.id ? dbUser : u)));
      return false;
    }

    dbUser.requestCount++;
    dbUser.lastRequestDate = new Date().toISOString();
    users[dbUserIndex] = dbUser;
    saveMockUsers(users);

    const { password: _pw, ...safeUser } = dbUser;
    updateCurrentUserSession(safeUser);

    return true;
  },
};
