import React, { useState } from 'react';
import { Search, MapPin, Hash, User, Loader2, ArrowRight, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { searchProperties } from '../services/attomService';
import { Property, SearchCriteria } from '../types';

const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'address' | 'apn' | 'owner'>('address');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Property[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResults(null);
    setError(null);
    try {
      const criteria: SearchCriteria = { type: activeTab, value: query };
      const data = await searchProperties(criteria);
      setResults(data);
      if (data.length === 0) {
          setError("No properties found matching your criteria.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during search. Please check your internet connection or API key.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 mb-4">Property Intelligence Search</h1>
        <p className="text-slate-500 text-lg">Access comprehensive ATTOM property data for loan origination.</p>
      </div>

      {/* Search Card */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200 mb-10">
        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50">
          <button
            onClick={() => setActiveTab('address')}
            className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center space-x-2 transition-colors ${
              activeTab === 'address' ? 'bg-white text-blue-600 border-t-2 border-t-blue-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <MapPin className="h-4 w-4" />
            <span>Address</span>
          </button>
          <button
            onClick={() => setActiveTab('apn')}
            className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center space-x-2 transition-colors ${
              activeTab === 'apn' ? 'bg-white text-blue-600 border-t-2 border-t-blue-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Hash className="h-4 w-4" />
            <span>APN</span>
          </button>
          <button
            onClick={() => setActiveTab('owner')}
            className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center space-x-2 transition-colors ${
              activeTab === 'owner' ? 'bg-white text-blue-600 border-t-2 border-t-blue-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Owner Name</span>
          </button>
        </div>

        {/* Input Area */}
        <div className="p-8">
          <form onSubmit={handleSearch} className="relative">
            <div className="flex items-center">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  activeTab === 'address' ? 'Enter full property address...' :
                  activeTab === 'apn' ? 'Enter APN (e.g. 123-456-789) or "APN, Zip"...' :
                  'Enter Owner\'s full name...'
                }
                className="w-full pl-12 pr-4 py-4 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-lg transition-shadow shadow-sm"
              />
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 h-6 w-6" />
              <button
                type="submit"
                disabled={loading}
                className="absolute right-2 top-2 bottom-2 bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-md font-medium transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Search'}
              </button>
            </div>
          </form>
          
          {/* Error Message Display */}
          {error && (
            <div className="mt-4 p-4 bg-red-50 text-red-700 border border-red-200 rounded-lg flex items-center space-x-2 animate-fade-in">
                <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Results Section */}
      {results && results.length > 0 && (
        <div className="animate-fade-in">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center">
            Found {results.length} Properties
          </h2>
          <div className="grid gap-6">
            {results.map((property) => (
              <div 
                key={property.id}
                className="bg-white rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col md:flex-row md:items-center justify-between group"
              >
                <div className="flex-grow space-y-2 mb-4 md:mb-0">
                  <div className="flex items-start justify-between md:justify-start md:space-x-4">
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {property.address.street}
                    </h3>
                    <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-medium">
                      AVM: ${property.avm.amount?.toLocaleString() || '-'}
                    </span>
                  </div>
                  <p className="text-slate-600">{property.address.city}, {property.address.state} {property.address.zip}</p>
                  
                  <div className="flex flex-wrap gap-4 text-sm text-slate-500 mt-2">
                    <span className="flex items-center space-x-1">
                      <User className="h-3 w-3" />
                      <span>{property.owner.name}</span>
                    </span>
                    <span className="w-px h-4 bg-slate-300 hidden md:block"></span>
                    <span>Built {property.details.yearBuilt || '-'}</span>
                    <span className="w-px h-4 bg-slate-300 hidden md:block"></span>
                    <span>{property.details.bedrooms || '-'} Bed / {property.details.bathrooms || '-'} Bath</span>
                  </div>

                  <div className="flex flex-wrap gap-4 text-sm mt-3">
                     <div className="bg-slate-100 px-3 py-1 rounded text-slate-700">
                        <span className="font-semibold">Last Refi:</span> {property.lienSummary.lastRefiDate || 'N/A'}
                     </div>
                     <div className="bg-slate-100 px-3 py-1 rounded text-slate-700">
                        <span className="font-semibold">Liens:</span> {property.lienSummary.totalCount}
                     </div>
                  </div>
                </div>

                <div className="md:pl-6 md:border-l md:border-slate-100">
                  <button 
                    onClick={() => navigate(`/property/${property.id}`)}
                    className="w-full md:w-auto bg-white border-2 border-slate-200 hover:border-blue-500 hover:text-blue-600 text-slate-700 px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center space-x-2"
                  >
                    <span>View Details</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchPage;