
import React from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Building2, Search, LayoutDashboard, LogOut, User } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import SearchPage from './pages/SearchPage';
import PropertyDetailPage from './pages/PropertyDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const Navbar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();
  
  if (!user) return null; // Don't show navbar on login/register pages usually, or keep it simple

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
          <div className="pl-6 border-l border-slate-700 flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-slate-300">
               <div className="bg-blue-900 p-1.5 rounded-full">
                 <User className="h-4 w-4 text-blue-300" />
               </div>
               <span className="hidden md:inline">{user.firstName} {user.lastName}</span>
            </div>
            <button 
                onClick={logout}
                className="text-slate-400 hover:text-white transition-colors flex items-center space-x-1"
                title="Sign Out"
            >
                <LogOut className="h-4 w-4" />
            </button>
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
