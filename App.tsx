
import React, { useState, useRef, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Building2, Search, LayoutDashboard, LogOut, User, ChevronDown, BarChart3 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import SearchPage from './pages/SearchPage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const UserMenu = () => {
    const { user, logout } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    if (!user) return null;

    // Calculate usage
    const usagePercent = Math.min((user.requestCount / user.maxRequests) * 100, 100);
    // Green for first 50%, Yellow for next 25% (50-75%), Red for last 25% (>75%)
    const usageColor = usagePercent > 75 ? 'bg-red-500' : usagePercent > 50 ? 'bg-yellow-500' : 'bg-emerald-500';
    
    // Format reset date (First day of next month)
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const resetDateStr = nextMonth.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

    return (
        <div className="relative" ref={dropdownRef}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center space-x-2 text-slate-300 hover:text-white transition-colors focus:outline-none"
            >
                <div className="bg-blue-900 p-1.5 rounded-full ring-2 ring-blue-900 ring-offset-2 ring-offset-slate-900">
                    <User className="h-4 w-4 text-blue-300" />
                </div>
                <span className="hidden md:inline font-medium">{user.firstName} {user.lastName}</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-3 w-72 bg-white rounded-lg shadow-xl py-2 border border-slate-100 z-50 animate-fade-in-down origin-top-right">
                    <div className="px-4 py-3 border-b border-slate-100">
                        <p className="text-sm font-bold text-slate-900">{user.firstName} {user.lastName}</p>
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                    
                    <div className="px-4 py-4 border-b border-slate-100 bg-slate-50/50">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider flex items-center">
                                <BarChart3 className="h-3 w-3 mr-1" />
                                Monthly Usage
                            </span>
                            <span className={`text-xs font-bold ${usagePercent > 75 ? 'text-red-600' : usagePercent > 50 ? 'text-yellow-600' : 'text-slate-700'}`}>
                                {user.requestCount} / {user.maxRequests}
                            </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2.5 mb-2 overflow-hidden">
                            <div 
                                className={`h-2.5 rounded-full transition-all duration-500 ${usageColor}`} 
                                style={{ width: `${usagePercent}%` }}
                            ></div>
                        </div>
                        <p className="text-[10px] text-slate-400 text-right">
                            Resets on {resetDateStr}
                        </p>
                    </div>

                    <div className="py-1">
                        <button 
                            onClick={() => { setIsOpen(false); logout(); }}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center transition-colors"
                        >
                            <LogOut className="h-4 w-4 mr-2" />
                            Sign Out
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

const Navbar = () => {
  const location = useLocation();
  const { user } = useAuth();
  
  if (!user) return null;

  return (
    <nav className="bg-slate-900 text-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2 font-bold text-xl hover:text-blue-400 transition-colors">
          <Building2 className="h-8 w-8 text-blue-500" />
          <span>LoanOfficer<span className="text-blue-500">Pro</span></span>
        </Link>
        <div className="flex items-center space-x-6 text-sm font-medium">
          <Link 
            to="/" 
            className={`flex items-center space-x-1 hover:text-blue-400 transition-colors ${location.pathname === '/' ? 'text-blue-400' : 'text-slate-300'}`}
          >
            <Search className="h-4 w-4" />
            <span className="hidden md:inline">Property Search</span>
          </Link>
          <div className="text-slate-500 cursor-not-allowed flex items-center space-x-1 hidden md:flex">
             <LayoutDashboard className="h-4 w-4" />
             <span>My Pipeline (Coming Soon)</span>
          </div>

          {/* User Menu */}
          <div className="pl-6 border-l border-slate-700">
            <UserMenu />
          </div>
        </div>
      </div>
    </nav>
  );
};

const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return (
        <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
            <Navbar />
            <main className="flex-grow container mx-auto px-4 py-8">
                {children}
            </main>
            <footer className="bg-slate-900 text-slate-400 py-6 mt-12">
            <div className="container mx-auto px-4 text-center text-sm">
                <p>&copy; {new Date().getFullYear()} LoanOfficer Pro. Powered by ATTOM Data Solutions & Gemini AI.</p>
            </div>
            </footer>
        </div>
    );
}

const App: React.FC = () => {
  return (
    <AuthProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected Routes */}
            <Route path="/" element={
                <ProtectedRoute>
                    <MainLayout>
                        <SearchPage />
                    </MainLayout>
                </ProtectedRoute>
            } />
            <Route path="/property/:id" element={
                <ProtectedRoute>
                    <MainLayout>
                        <PropertyDetailPage />
                    </MainLayout>
                </ProtectedRoute>
            } />
          </Routes>
        </Router>
    </AuthProvider>
  );
};

export default App;
