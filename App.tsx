import React from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Building2, Search, LayoutDashboard } from 'lucide-react';
import SearchPage from './pages/SearchPage';
import PropertyDetailPage from './pages/PropertyDetailPage';

const Navbar = () => {
  const location = useLocation();
  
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
            <span>Property Search</span>
          </Link>
          <div className="text-slate-500 cursor-not-allowed flex items-center space-x-1 hidden md:flex">
             <LayoutDashboard className="h-4 w-4" />
             <span>My Pipeline (Coming Soon)</span>
          </div>
        </div>
      </div>
    </nav>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
        <Navbar />
        
        <main className="flex-grow container mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<SearchPage />} />
            <Route path="/property/:id" element={<PropertyDetailPage />} />
          </Routes>
        </main>
        <footer className="bg-slate-900 text-slate-400 py-6 mt-12">
          <div className="container mx-auto px-4 text-center text-sm">
            <p>&copy; {new Date().getFullYear()} LoanOfficer Pro. Powered by ATTOM Data Solutions & Gemini AI.</p>
          </div>
        </footer>
      </div>
    </Router>
  );
};

export default App;
