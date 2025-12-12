
import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Hash, User, Loader2, ArrowRight, AlertTriangle, Copy, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { searchProperties } from '../services/attomService';
import { Property, SearchCriteria } from '../types';

interface AddressSuggestion {
  place_id: number;
  display_name: string;
  address?: {
    house_number?: string;
    road?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    hamlet?: string;
    state?: string;
    postcode?: string;
  };
}

const US_STATE_MAP: Record<string, string> = {
  "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA",
  "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE", "District of Columbia": "DC", "Florida": "FL",
  "Georgia": "GA", "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA",
  "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD",
  "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO",
  "Montana": "MT", "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ",
  "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH",
  "Oklahoma": "OK", "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI", "South Carolina": "SC",
  "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT",
  "Virginia": "VA", "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY"
};

const ApnBadge = ({ apn }: { apn: string }) => {
    const [copied, setCopied] = useState(false);
    
    const handleCopy = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard.writeText(apn);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div 
            className="flex items-center space-x-1 cursor-pointer hover:bg-slate-100 rounded px-1.5 py-0.5 -ml-1.5 transition-colors group/copy"
            onClick={handleCopy}
            title="Click to copy APN"
        >
            <Hash className="h-3 w-3" />
            <span>APN: {apn}</span>
            <span className="ml-1 text-slate-400 opacity-0 group-hover/copy:opacity-100 transition-opacity">
                {copied ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3 hover:text-blue-600" />}
            </span>
        </div>
    );
};

const SearchPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'address' | 'apn' | 'owner'>('address');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Property[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ownerState, setOwnerState] = useState('');
  const [ownerCounty, setOwnerCounty] = useState('');
  
  // Independent state/county for APN to prevent state collision when switching tabs
  const [apnState, setApnState] = useState('');
  const [apnCounty, setApnCounty] = useState('');

  // Autocomplete state
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Debounce logic for fetching suggestions
  useEffect(() => {
    // Only fetch for address tab and if query is long enough
    if (activeTab !== 'address' || query.length < 3) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsFetchingSuggestions(true);
      try {
        // Using OpenStreetMap Nominatim API for free address autocomplete
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=5&countrycodes=us`
        );
        if (response.ok) {
          const data: AddressSuggestion[] = await response.json();
          setSuggestions(data);
          setShowSuggestions(true);
        }
      } catch (err) {
        console.warn("Autocomplete fetch failed", err);
      } finally {
        setIsFetchingSuggestions(false);
      }
    }, 300); // 300ms debounce

    return () => clearTimeout(timer);
  }, [query, activeTab]);

  // Handle clicking outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const resetForm = () => {
      setQuery(''); 
      setSuggestions([]); 
      setError(null); 
      setOwnerCounty('');
      setApnCounty('');
      // We keep State selections as they are often sticky
  };

  const handleSelectSuggestion = (suggestion: AddressSuggestion) => {
    if (suggestion.address) {
       const { house_number, road, city, town, village, municipality, hamlet, state, postcode } = suggestion.address;
       const streetPart = [house_number, road].filter(Boolean).join(' ');
       // Nominatim returns various locality types; grab the most relevant one
       const cityPart = city || town || village || municipality || hamlet || '';
       const stateAbbr = state ? (US_STATE_MAP[state] || state) : '';
       const zipPart = postcode || '';

       // Format strictly as: Street, City, State Zip
       // This format works reliably with the parsing logic in attomService (which splits on the first comma)
       let formattedAddress = '';
       
       if (streetPart && cityPart) {
           formattedAddress = `${streetPart}, ${cityPart}, ${stateAbbr} ${zipPart}`;
       } else if (streetPart) {
           // Fallback if city missing (unlikely but possible)
           formattedAddress = `${streetPart}, ${stateAbbr} ${zipPart}`;
       } else {
           // Fallback to display name if we can't parse a street
           formattedAddress = suggestion.display_name;
       }
       
       // Clean up any double spaces or trailing/leading whitespace/commas
       formattedAddress = formattedAddress.replace(/\s+/g, ' ').replace(/,\s*,/g, ',').trim();
       
       setQuery(formattedAddress);
    } else {
       setQuery(suggestion.display_name);
    }
    setShowSuggestions(false);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    if (activeTab === 'owner') {
        if (!ownerState) {
            setError("Please select a state for owner search to narrow down results.");
            return;
        }
        if (!ownerCounty) {
            setError("Please enter a County. ATTOM data is organized by county recorder records.");
            return;
        }
    }

    if (activeTab === 'apn' && !query.includes(',')) {
        // If they haven't provided a zip in the input string (e.g. "123, 90210")
        // Then we strongly suggest checking state/county
        if (!apnState && !apnCounty) {
           // We don't block it because raw APN search *can* work sometimes, but we warn if no results
        }
    }

    // Close suggestions if open
    setShowSuggestions(false);

    setLoading(true);
    setResults(null);
    setError(null);
    try {
      const criteria: SearchCriteria = { 
          type: activeTab, 
          value: query,
          state: activeTab === 'owner' ? ownerState : (activeTab === 'apn' ? apnState : undefined),
          county: activeTab === 'owner' ? ownerCounty : (activeTab === 'apn' ? apnCounty : undefined)
      };
      
      const data = await searchProperties(criteria);
      setResults(data);
      if (data.length === 0) {
          if (activeTab === 'apn') {
              setError("No properties found for this APN. Try providing the County or Zip Code, or try variations of the APN format (with or without dashes).");
          } else {
              setError("No properties found matching your criteria. Ensure the State and County are correct.");
          }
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
      <div className="bg-white rounded-xl shadow-lg overflow-visible border border-slate-200 mb-10 z-20 relative">
        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 rounded-t-xl">
          <button
            onClick={() => { setActiveTab('address'); resetForm(); }}
            className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center space-x-2 transition-colors first:rounded-tl-xl ${
              activeTab === 'address' ? 'bg-white text-blue-600 border-t-2 border-t-blue-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <MapPin className="h-4 w-4" />
            <span>Address</span>
          </button>
          <button
            onClick={() => { setActiveTab('apn'); resetForm(); }}
            className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center space-x-2 transition-colors ${
              activeTab === 'apn' ? 'bg-white text-blue-600 border-t-2 border-t-blue-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Hash className="h-4 w-4" />
            <span>APN</span>
          </button>
          <button
            onClick={() => { setActiveTab('owner'); resetForm(); }}
            className={`flex-1 py-4 text-sm font-semibold flex items-center justify-center space-x-2 transition-colors last:rounded-tr-xl ${
              activeTab === 'owner' ? 'bg-white text-blue-600 border-t-2 border-t-blue-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Owner Name</span>
          </button>
        </div>

        {/* Input Area */}
        <div className="p-8 relative" ref={wrapperRef}>
          <form onSubmit={handleSearch} className="relative z-20">
            <div className="flex items-center relative">
              
              {/* State & County Inputs (Used for BOTH Owner and APN tabs now) */}
              {(activeTab === 'owner' || activeTab === 'apn') && (
                <>
                <div className="mr-2 relative h-full">
                    <select
                        value={activeTab === 'owner' ? ownerState : apnState}
                        onChange={(e) => activeTab === 'owner' ? setOwnerState(e.target.value) : setApnState(e.target.value)}
                        className="appearance-none h-full py-4 pl-4 pr-8 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-lg text-slate-700 cursor-pointer min-w-[120px]"
                    >
                        <option value="">State</option>
                        {Object.entries(US_STATE_MAP).sort().map(([name, code]) => (
                            <option key={code} value={code}>{name}</option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>
                <div className="mr-2 relative h-full">
                    <input 
                        type="text" 
                        placeholder="County (e.g. Orange)"
                        value={activeTab === 'owner' ? ownerCounty : apnCounty}
                        onChange={(e) => activeTab === 'owner' ? setOwnerCounty(e.target.value) : setApnCounty(e.target.value)}
                        className="h-full py-4 px-4 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-lg text-slate-700 w-56" 
                    />
                </div>
                </>
              )}
              
              <div className="relative flex-grow">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => { if(suggestions.length > 0) setShowSuggestions(true); }}
                    autoComplete="off"
                    placeholder={
                      activeTab === 'address' ? 'Enter full property address...' :
                      activeTab === 'apn' ? 'Enter APN (e.g. 123-456-789)...' :
                      'Enter Owner\'s full name (e.g. John Smith)'
                    }
                    className="w-full pl-12 pr-4 py-4 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-lg transition-shadow shadow-sm"
                  />
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 h-6 w-6" />
              </div>
              
              {/* Spinner for suggestion fetch */}
              {isFetchingSuggestions && (
                 <div className="absolute right-28 top-1/2 transform -translate-y-1/2">
                    <Loader2 className="h-4 w-4 text-slate-300 animate-spin" />
                 </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="absolute right-2 top-2 bottom-2 bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-md font-medium transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Search'}
              </button>
            </div>
            
            {/* Helper Text for APN */}
            {activeTab === 'apn' && (
                <div className="mt-2 text-xs text-slate-500 flex items-center space-x-1">
                   <AlertTriangle className="h-3 w-3" />
                   <span>Tip: APNs are unique only within a county. Selecting a County increases accuracy.</span>
                </div>
            )}
          </form>

          {/* Autocomplete Dropdown */}
          {showSuggestions && suggestions.length > 0 && activeTab === 'address' && (
            <div className="absolute left-8 right-8 top-full mt-1 bg-white border border-slate-200 rounded-b-xl shadow-xl z-30 overflow-hidden animate-fade-in-down origin-top">
              <ul>
                {suggestions.map((item) => (
                  <li 
                    key={item.place_id}
                    onClick={() => handleSelectSuggestion(item)}
                    className="px-4 py-3 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-none flex items-start space-x-3 transition-colors"
                  >
                    <MapPin className="h-5 w-5 text-slate-400 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-700 text-sm font-medium">{item.display_name}</span>
                  </li>
                ))}
              </ul>
              <div className="px-4 py-1.5 bg-slate-50 border-t border-slate-100 flex justify-end">
                 <span className="text-[10px] text-slate-400 uppercase font-semibold">Address Suggestions</span>
              </div>
            </div>
          )}
          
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
                <div className="flex-grow space-y-3 mb-4 md:mb-0">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {property.address.street}
                        </h3>
                        <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded border border-slate-200 uppercase tracking-wider whitespace-nowrap">
                            {property.details.propertyType || 'Residential'}
                        </span>
                    </div>
                    <p className="text-slate-600">{property.address.city}, {property.address.state} {property.address.zip}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-1">
                      <div>
                         <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Living Area</div>
                         <div className="font-semibold text-slate-800 text-sm">{property.details.sqFt ? `${property.details.sqFt.toLocaleString()} sqft` : '-'}</div>
                      </div>
                      <div>
                         <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Lot Size</div>
                         <div className="font-semibold text-slate-800 text-sm">{property.extended?.lot?.lotSizeSqFt ? `${property.extended.lot.lotSizeSqFt.toLocaleString()} sqft` : '-'}</div>
                      </div>
                      <div>
                         <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Bed / Bath</div>
                         <div className="font-semibold text-slate-800 text-sm">{property.details.bedrooms || '-'} bd / {property.details.bathrooms || '-'} ba</div>
                      </div>
                      <div>
                         <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Year Built</div>
                         <div className="font-semibold text-slate-800 text-sm">{property.details.yearBuilt || '-'}</div>
                      </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-500 pt-2 border-t border-slate-50">
                    <span className="flex items-center space-x-1">
                      <User className="h-3 w-3" />
                      <span className="truncate max-w-[200px]" title={property.owner.name}>{property.owner.name}</span>
                    </span>
                    <ApnBadge apn={property.apn} />
                  </div>

                  {/* Transaction Badges (only if available) */}
                  {property.meta?.transactionDataAvailable && (
                    <div className="flex flex-wrap gap-2 text-xs mt-1">
                        <div className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100">
                            <strong>Liens:</strong> {property.lienSummary.totalCount}
                        </div>
                    </div>
                  )}
                </div>

                <div className="md:pl-6 md:border-l md:border-slate-100 flex items-center">
                  <button 
                    onClick={() => navigate(`/property/${property.id}`)}
                    className="w-full md:w-auto bg-white border-2 border-slate-200 hover:border-blue-500 hover:text-blue-600 text-slate-700 px-6 py-3 rounded-lg font-semibold transition-all flex items-center justify-center space-x-2 whitespace-nowrap"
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
