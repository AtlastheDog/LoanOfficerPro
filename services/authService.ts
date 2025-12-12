
import { User, AuthResponse } from '../types';

// Storage keys
const USERS_STORAGE_KEY = 'loan_officer_pro_users';
const CURRENT_USER_KEY = 'loan_officer_pro_session';

// Helper to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Mock database interactions
const getUsers = (): any[] => {
  const usersJson = localStorage.getItem(USERS_STORAGE_KEY);
  return usersJson ? JSON.parse(usersJson) : [];
};

const saveUsers = (users: any[]) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};

export const authService = {
  // Login
  async login(email: string, password: string): Promise<AuthResponse> {
    await delay(800); // Simulate API latency

    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // In a real app, we would return a JWT here. 
    // We strip the password before returning the user object.
    const { password: _, ...safeUser } = user;
    
    const response: AuthResponse = {
      user: safeUser as User,
      token: 'mock-jwt-token-' + Date.now()
    };

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response));
    return response;
  },

  // NEW: Guest Login for Dev
  async loginAsGuest(): Promise<AuthResponse> {
    await delay(400); 
    const guestUser: User = {
      id: 'guest-dev-id',
      firstName: 'Guest',
      lastName: 'Developer',
      email: 'dev@loanofficer.pro',
      createdAt: new Date().toISOString()
    };
    
    const response: AuthResponse = {
      user: guestUser,
      token: 'mock-guest-token-' + Date.now()
    };

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response));
    return response;
  },

  // Register
  async register(firstName: string, lastName: string, email: string, password: string): Promise<AuthResponse> {
    await delay(800);

    const users = getUsers();
    
    // Check if user exists
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('An account with this email already exists');
    }

    const newUser = {
      id: crypto.randomUUID(),
      firstName,
      lastName,
      email,
      password, // In a real app, this MUST be hashed (bcrypt/argon2)
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    const { password: _, ...safeUser } = newUser;
    
    const response: AuthResponse = {
      user: safeUser as User,
      token: 'mock-jwt-token-' + Date.now()
    };

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response));
    return response;
  },

  // Logout
  logout(): void {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  // Get Current User (Session check)
  getCurrentUser(): User | null {
    const sessionJson = localStorage.getItem(CURRENT_USER_KEY);
    if (!sessionJson) return null;
    try {
      const session = JSON.parse(sessionJson);
      return session.user;
    } catch {
      return null;
    }
  }
};
