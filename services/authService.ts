
import { User, AuthResponse } from '../types';

// Storage keys
const USERS_STORAGE_KEY = 'loan_officer_pro_users';
const CURRENT_USER_KEY = 'loan_officer_pro_session';

// Constants
const DEFAULT_MAX_REQUESTS = 360;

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

const updateCurrentUserSession = (user: User) => {
    // We update the session token so the UI reflects the new count immediately
    const sessionJson = localStorage.getItem(CURRENT_USER_KEY);
    if (sessionJson) {
        const session = JSON.parse(sessionJson);
        session.user = user;
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(session));
    }
}

// Check if we need to reset the counter (New Month)
const checkMonthlyReset = (user: User): User => {
    const now = new Date();
    const lastDate = new Date(user.lastRequestDate || user.createdAt);
    
    // Check if the month or year has changed
    if (now.getMonth() !== lastDate.getMonth() || now.getFullYear() !== lastDate.getFullYear()) {
        return {
            ...user,
            requestCount: 0,
            lastRequestDate: now.toISOString()
        };
    }
    return user;
};

export const authService = {
  // Login
  async login(email: string, password: string): Promise<AuthResponse> {
    await delay(800); // Simulate API latency

    const users = getUsers();
    let user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Initialize usage fields for legacy users if missing
    if (typeof user.requestCount === 'undefined') {
        user.requestCount = 0;
        user.maxRequests = DEFAULT_MAX_REQUESTS;
        user.lastRequestDate = new Date().toISOString();
        // Save back to DB
        saveUsers(users.map(u => u.id === user.id ? user : u));
    }

    // Check reset on login
    const updatedUser = checkMonthlyReset(user);
    if (updatedUser !== user) {
        user = updatedUser;
        saveUsers(users.map(u => u.id === user.id ? user : u));
    }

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
      createdAt: new Date().toISOString(),
      requestCount: 145, // Simulating some usage
      maxRequests: DEFAULT_MAX_REQUESTS,
      lastRequestDate: new Date().toISOString()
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
      createdAt: new Date().toISOString(),
      requestCount: 0,
      maxRequests: DEFAULT_MAX_REQUESTS,
      lastRequestDate: new Date().toISOString()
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
      // We also check "DB" to get latest count in case it updated in another tab
      // But for simple single-page usage, trusting session or refreshing from DB is fine.
      // Let's refresh from DB to be safe if not guest
      if (session.user.id !== 'guest-dev-id') {
          const users = getUsers();
          const freshUser = users.find(u => u.id === session.user.id);
          if (freshUser) {
              const resetUser = checkMonthlyReset(freshUser);
              if (resetUser !== freshUser) {
                  saveUsers(users.map(u => u.id === resetUser.id ? resetUser : u));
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

  // ** Core Logic for Rate Limiting **
  // This is called by attomService before making a request
  checkAndIncrementUsage(): boolean {
      const sessionJson = localStorage.getItem(CURRENT_USER_KEY);
      if (!sessionJson) return false; // No user, block request (or handle as public if allowed, but here we block)

      const session = JSON.parse(sessionJson);
      let currentUser = session.user;

      // If Guest, we just increment local session for demo purposes (no DB persistence needed really)
      if (currentUser.id === 'guest-dev-id') {
         if (currentUser.requestCount >= currentUser.maxRequests) {
             return false;
         }
         currentUser.requestCount++;
         currentUser.lastRequestDate = new Date().toISOString();
         updateCurrentUserSession(currentUser);
         return true;
      }

      // For Real Users, access DB
      const users = getUsers();
      const dbUserIndex = users.findIndex(u => u.id === currentUser.id);
      
      if (dbUserIndex === -1) return false; // User deleted?

      let dbUser = users[dbUserIndex];
      
      // 1. Check Month Reset (JIC)
      dbUser = checkMonthlyReset(dbUser);

      // 2. Check Limit
      if (dbUser.requestCount >= dbUser.maxRequests) {
          // Sync session just in case
          updateCurrentUserSession(dbUser);
          saveUsers(users.map(u => u.id === dbUser.id ? dbUser : u)); // Save the reset if it happened
          return false;
      }

      // 3. Increment
      dbUser.requestCount++;
      dbUser.lastRequestDate = new Date().toISOString();

      // 4. Save
      users[dbUserIndex] = dbUser;
      saveUsers(users);
      
      // 5. Update Session (for UI)
      const { password: _, ...safeUser } = dbUser;
      updateCurrentUserSession(safeUser);

      return true;
  }
};
