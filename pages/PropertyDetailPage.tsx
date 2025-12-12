import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Home, FileText, DollarSign, Activity, AlertCircle, CheckCircle, File, Sparkles, Loader2, AlertTriangle, ChevronDown, ChevronUp, Landmark, ExternalLink, FileSearch, User, Link2, ListChecks, Type, ThumbsUp, ThumbsDown, ShieldCheck, Calendar } from 'lucide-react';
import { getPropertyProfile, getPropertyTransactions, getPropertyTax } from '../services/attomService';
import { findDocumentSources } from '../services/geminiService';
import { Property, TransactionEvent } from '../types';

// Simple Google Icon SVG component as it's not in lucide-react
const GoogleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 48 48" className="h-4 w-4">
        <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C12.955 4 4 12.955 4 24s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"></path>
        <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C16.318 4 9.656 8.337 6.306 14.691z"></path>
        <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.222 0-9.519-3.483-11.127-8.161l-6.522 5.025C9.505 39.556 16.227 44 24 44z"></path>
        <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C44.572 34.041 48 27.455 48 20c0-1.341-.138-2.65-.389-3.917z"></path>
    </svg>
);


// --- AI Response Display Component ---
const AiResponseDisplay: React.FC<{ content: string; propertyId: number }> = ({ content, propertyId }) => {
    const [feedbackSubmitted, setFeedbackSubmitted] = useState<string | null>(null);

    const handleFeedback = (rating: 'good' | 'bad') => {
        setFeedbackSubmitted(rating);
    };

    const parsedContent = useMemo(() => {
        const portals: { title: string; query: string }[] = [];
        let guide = { query: '', instructions: '', docTypes: [] as string[] };
        
        const queryRegex = /\[search_query:\s*"(.*?)"\]/;

        const sections = content.split('### ');
        
        sections.forEach(section => {
            if (section.startsWith('Key Portals')) {
                const portalLines = section.split('\n').filter(line => line.startsWith('-'));
                portalLines.forEach(line => {
                    const titleMatch = line.match(/-\s*\*\*(.*?):\*\*/);
                    const queryMatch = line.match(queryRegex);
                    if (titleMatch && queryMatch) {
                        portals.push({ title: titleMatch[1].trim(), query: queryMatch[1].trim() });
                    }
                });
            } else if (section.startsWith('Owner Search Guide')) {
                const instructionsRegex = /2\.\s*\*\*Search Instructions:\*\*\s*(.*)/;
                const docTypesRegex = /3\.\s*\*\*Key Document Types:\*\*\s*(.*)/;

                const queryMatch = section.match(queryRegex);
                if (queryMatch) guide.query = queryMatch[1].trim();

                const instructionsMatch = section.match(instructionsRegex);
                if (instructionsMatch) guide.instructions = instructionsMatch[1].trim();
                
                const docTypesMatch = section.match(docTypesRegex);
                if (docTypesMatch) guide.docTypes = docTypesMatch[1].split(',').map(s => s.trim().replace(/\*/g, ''));
            }
        });

        return { portals, guide };
    }, [content]);

    const createGoogleSearchUrl = (query: string) => {
        return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    };

    return (
        <div className="bg-white p-6 rounded-lg border border-indigo-100 shadow-sm">
            <div className="space-y-8">
                {/* Key Portals */}
                {parsedContent.portals.length > 0 && (
                    <div>
                        <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center space-x-2">
                            <Landmark className="h-5 w-5 text-indigo-500" />
                            <span>Key Portals Search</span>
                        </h3>
                        <div className="space-y-3">
                            {parsedContent.portals.map((portal, index) => (
                                <a href={createGoogleSearchUrl(portal.query)} key={index} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors group">
                                    <div className="flex items-center space-x-3">
                                       <GoogleIcon />
                                       <span className="font-medium text-slate-700">{`Search for ${portal.title}`}</span>
                                    </div>
                                    <ExternalLink className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
                                </a>
                            ))}
                        </div>
                    </div>
                )}

                {/* Owner Search Guide */}
                {parsedContent.guide.query && (
                    <div>
                        <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center space-x-2">
                            <User className="h-5 w-5 text-indigo-500" />
                            <span>Owner Search Guide</span>
                        </h3>
                        <div className="space-y-4 text-sm">
                             <div className="p-3 bg-slate-50 rounded-lg">
                                <a href={createGoogleSearchUrl(parsedContent.guide.query)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between group">
                                    <div className="flex items-center space-x-3">
                                        <GoogleIcon />
                                        <span className="font-semibold text-blue-600 group-hover:underline">Launch Owner Name Search</span>
                                    </div>
                                    <ExternalLink className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
                                </a>
                            </div>
                            <div className="p-3 bg-slate-50 rounded-lg">
                                <div className="flex items-start space-x-3">
                                    <ListChecks className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                                    <div>
                                        <div className="text-slate-500 font-semibold">Instructions</div>
                                        <p className="text-slate-800">{parsedContent.guide.instructions}</p>
                                    </div>
                                </div>
                            </div>
                             <div className="p-3 bg-slate-50 rounded-lg">
                                 <div className="flex items-start space-x-3">
                                     <Type className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                                     <div>
                                         <div className="text-slate-500 font-semibold">Key Document Types</div>
                                         <div className="flex flex-wrap gap-2 mt-2">
                                             {parsedContent.guide.docTypes.map((type, i) => (
                                                 <span key={i} className="bg-slate-200 text-slate-700 text-xs font-mono px-2 py-1 rounded">{type}</span>
                                             ))}
                                         </div>
                                     </div>
                                 </div>
                             </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Feedback Section */}
            <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                {feedbackSubmitted ? (
                    <div className="text-sm text-slate-500 font-medium animate-fade-in flex items-center justify-center space-x-2">
                       <CheckCircle className="h-4 w-4 text-green-500"/>
                       <span>Thank you for your feedback!</span>
                    </div>
                ) : (
                    <div className="flex items-center justify-center space-x-4">
                        <p className="text-sm font-medium text-slate-600">Was this guide helpful?</p>
                        <div className="flex items-center space-x-2">
                           <button onClick={() => handleFeedback('good')} className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-green-100 hover:text-green-700 text-slate-600 transition-colors">
                               <ThumbsUp className="h-4 w-4"/>
                               <span className="text-sm font-medium">Yes</span>
                           </button>
                           <button onClick={() => handleFeedback('bad')} className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-red-100 hover:text-red-700 text-slate-600 transition-colors">
                               <ThumbsDown className="h-4 w-4"/>
                               <span className="text-sm font-medium">No</span>
                           </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};


const PropertyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  
  // Accordion States
  const [isHomeDetailsOpen, setIsHomeDetailsOpen] = useState(false);
  // Default to true for Open Mortgage Liens as data is eager-loaded
  const [isOpenMortgageLiensOpen, setIsOpenMortgageLiensOpen] = useState(true);
  const [isAllLiensOpen, setIsAllLiensOpen] = useState(false);
  const [isTaxHistoryOpen, setIsTaxHistoryOpen] = useState(false);

  // Lazy Loading Status States
  // transactionsLoaded starts true now because we fetch them on init
  const [transactionsLoaded, setTransactionsLoaded] = useState(true);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [taxLoaded, setTaxLoaded] = useState(false);
  const [loadingTax, setLoadingTax] = useState(false);

  useEffect(() => {
    const fetchProperty = async () => {
      if (id) {
        setLoading(true);
        setError(null);
        try {
          // 1. Initial Load - Fetches Profile AND Transactions (Parallel)
          const data = await getPropertyProfile(parseInt(id, 10));
          setProperty(data);
          // Ensure we mark transactions as loaded so we don't try to fetch again
          setTransactionsLoaded(true); 
        } catch (error: any) {
          console.error("Failed to load property", error);
          setError(error.message || "An unexpected error occurred while loading property details.");
        } finally {
          setLoading(false);
        }
      }
    };
    fetchProperty();
  }, [id]);

  // Handler now just toggles UI state since data is eager loaded
  const handleToggleTransactions = async (isOpenNow: boolean, setOpenState: (v: boolean) => void) => {
    setOpenState(isOpenNow);
    // Data is already loaded on mount, so no additional fetch logic required here.
    // We keep the state variables (transactionsLoaded) for compatibility if we ever switch back.
  };

  const handleToggleTax = async (isOpenNow: boolean) => {
      setIsTaxHistoryOpen(isOpenNow);
      if (isOpenNow && !taxLoaded && property && !loadingTax) {
          setLoadingTax(true);
          try {
              const data = await getPropertyTax(property.id);
              setProperty(prev => prev ? ({ ...prev, taxHistory: data.taxHistory }) : null);
              setTaxLoaded(true);
          } catch(e) {
              console.error("Failed to load tax", e);
          } finally {
              setLoadingTax(false);
          }
      }
  };

  // Sort transaction history by date descending
  const sortedTransactionHistory = useMemo(() => {
    if (!property) return [];
    return [...property.transactionHistory]
      .sort((a, b) => {
        const dateA = a.recordingDate ? new Date(a.recordingDate).getTime() : 0;
        const dateB = b.recordingDate ? new Date(b.recordingDate).getTime() : 0;
        if (isNaN(dateA) || isNaN(dateB)) return 0;
        return dateB - dateA;
      });
  }, [property]);

  // Filter for Open Mortgage Liens
  const openLiens = useMemo(() => {
      if (!property) return [];
      return property.transactionHistory
          .filter(t => t.eventCategory === 'Mortgage' && t.status === 'Open')
          .sort((a, b) => (a.lienPosition || 99) - (b.lienPosition || 99));
  }, [property]);

  const handleFindDocSources = async () => {
    if (!property) return;
    setAnalyzing(true);
    try {
      const txHistory = sortedTransactionHistory;
      const analysis = await findDocumentSources(property, txHistory.slice(0, 5));
      setAiAnalysis(analysis);
    } catch (e) {
      console.error(e);
      setAiAnalysis("An error occurred while trying to find document sources.");
    } finally {
      setAnalyzing(false);
    }
  };

  const getOrdinalSuffix = (i: number) => {
    const j = i % 10, k = i % 100;
    if (j === 1 && k !== 11) return "st";
    if (j === 2 && k !== 12) return "nd";
    if (j === 3 && k !== 13) return "rd";
    return "th";
  };

  const formatLoanDetails = (item: TransactionEvent) => {
      const parts = [];
      if (item.term) parts.push(item.term);
      if (item.loanType) parts.push(item.loanType);
      if (item.interestRateMode) parts.push(`(${item.interestRateMode})`);
      const result = parts.join(' / ');
      return result.length > 0 ? result : '-';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        <span className="ml-2 text-slate-500">Loading property details...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto mt-10 p-6 bg-red-50 border border-red-200 rounded-xl">
         <div className="flex items-start space-x-4">
            <AlertTriangle className="h-6 w-6 text-red-600 flex-shrink-0 mt-1" />
            <div>
               <h2 className="text-lg font-bold text-red-800">Error Loading Property</h2>
               <p className="text-red-700 mt-1">{error}</p>
               <div className="mt-4">
                  <Link to="/" className="text-red-800 hover:text-red-900 font-semibold underline">
                     Return to Search
                  </Link>
               </div>
            </div>
         </div>
      </div>
    );
  }

  if (!property) return null;

  const { extended } = property;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header / Navigation */}
      <div>
        <Link to="/" className="inline-flex items-center text-slate-500 hover:text-blue-600 transition-colors mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Search
        </Link>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8 relative overflow-hidden">
          {property.meta?.isMock && (
             <div className="absolute top-0 right-0 bg-yellow-100 text-yellow-800 text-xs font-bold px-3 py-1 rounded-bl-lg border-b border-l border-yellow-200">
               DEMO DATA
             </div>
          )}
          <div className="flex flex-col md:flex-row md:items-start justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">{property.address.street}</h1>
              <p className="text-lg text-slate-600 mt-1">{property.address.city}, {property.address.state} {property.address.zip}</p>
              <div className="flex items-center space-x-4 mt-4 text-sm text-slate-500">
                <span className="bg-slate-100 px-3 py-1 rounded-full">APN: {property.apn}</span>
                <span className="bg-slate-100 px-3 py-1 rounded-full">Owner: {property.owner.name}</span>
                <span className="bg-slate-100 px-3 py-1 rounded-full capitalize">{property.details.propertyType}</span>
              </div>
            </div>
            <div className="mt-6 md:mt-0 text-right">
              <div className="text-sm text-slate-500 font-medium uppercase tracking-wider mb-1">Estimated Value (AVM)</div>
              <div className="text-4xl font-bold text-emerald-600">${property.avm.amount?.toLocaleString() || '-'}</div>
              <div className="text-xs text-slate-400 mt-1">Confidence Score: {property.avm.confidenceScore}/100</div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-100">
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="text-slate-400 text-xs font-bold uppercase">Year Built</div>
              <div className="text-xl font-semibold text-slate-800">{property.details.yearBuilt || '-'}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="text-slate-400 text-xs font-bold uppercase">Living Area</div>
              <div className="text-xl font-semibold text-slate-800">{property.details.sqFt?.toLocaleString() || '-'} sqft</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="text-slate-400 text-xs font-bold uppercase">Bed / Bath</div>
              <div className="text-xl font-semibold text-slate-800">{property.details.bedrooms || '-'} / {property.details.bathrooms || '-'}</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="text-slate-400 text-xs font-bold uppercase">Open Liens</div>
              {/* If summary exists from basic profile (it might be 0 until fetched), we show it. 
                  Actually, basic profile doesn't have open lien count, so it defaults to 0. 
                  We can show '-' if not loaded yet to be precise. */}
              <div className="text-xl font-semibold text-slate-800">
                  {transactionsLoaded ? property.lienSummary.totalCount : '-'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Home Details Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <button
          onClick={() => setIsHomeDetailsOpen(!isHomeDetailsOpen)}
          className="w-full px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50 hover:bg-slate-100 transition-colors"
        >
          <div className="flex items-center space-x-2">
            <Home className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">Home Details</h2>
          </div>
          {isHomeDetailsOpen ? <ChevronUp className="h-5 w-5 text-slate-500" /> : <ChevronDown className="h-5 w-5 text-slate-500" />}
        </button>
        {isHomeDetailsOpen && (
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm animate-fade-in">
             <div className="space-y-4">
               <h3 className="font-semibold text-slate-900 border-b border-slate-100 pb-2 uppercase text-xs tracking-wider">Utilities & Systems</h3>
               <div className="grid grid-cols-2 gap-y-2">
                 <div className="text-slate-500">Heating Fuel</div>
                 <div className="font-medium text-slate-800">{extended.utilities.heatingFuel}</div>
                 <div className="text-slate-500">Heating System</div>
                 <div className="font-medium text-slate-800">{extended.utilities.heatingType}</div>
               </div>
             </div>

             <div className="space-y-4">
               <h3 className="font-semibold text-slate-900 border-b border-slate-100 pb-2 uppercase text-xs tracking-wider">Structure & Exterior</h3>
               <div className="grid grid-cols-2 gap-y-2">
                 <div className="text-slate-500">Stories</div>
                 <div className="font-medium text-slate-800">{extended.structure.levels || '-'}</div>
                 <div className="text-slate-500">Effective Year</div>
                 <div className="font-medium text-slate-800">{extended.structure.effectiveYearBuilt || '-'}</div>
                 <div className="text-slate-500">Condition</div>
                 <div className="font-medium text-slate-800">{extended.structure.condition || '-'}</div>
                 <div className="text-slate-500">Construction</div>
                 <div className="font-medium text-slate-800">{extended.structure.wallType || '-'}</div>
                 <div className="text-slate-500">View</div>
                 <div className="font-medium text-slate-800 capitalize">{extended.structure.view?.replace('VIEW - ', '').toLowerCase() || '-'}</div>
               </div>
             </div>

             <div className="space-y-4">
               <h3 className="font-semibold text-slate-900 border-b border-slate-100 pb-2 uppercase text-xs tracking-wider">Interior & Layout</h3>
               <div className="grid grid-cols-2 gap-y-2">
                 <div className="text-slate-500">Total Rooms</div>
                 <div className="font-medium text-slate-800">{extended.rooms.roomsTotal || '-'}</div>
                 <div className="text-slate-500">Basement</div>
                 <div className="font-medium text-slate-800">{extended.interior.basementSize ? `${extended.interior.basementSize} sqft` : 'None'}</div>
                 <div className="text-slate-500">Fireplaces</div>
                 <div className="font-medium text-slate-800">{extended.interior.fireplaceCount || 0}</div>
                 <div className="text-slate-500">Bath Fixtures</div>
                 <div className="font-medium text-slate-800">{extended.rooms.bathFixtures || '-'}</div>
               </div>
             </div>
             
             <div className="space-y-4">
               <h3 className="font-semibold text-slate-900 border-b border-slate-100 pb-2 uppercase text-xs tracking-wider">Parking & Garage</h3>
               <div className="grid grid-cols-2 gap-y-2">
                 <div className="text-slate-500">Type</div>
                 <div className="font-medium text-slate-800">{extended.parking.type || 'None'}</div>
                 <div className="text-slate-500">Area</div>
                 <div className="font-medium text-slate-800">{extended.parking.size ? `${extended.parking.size} sqft` : '-'}</div>
               </div>
             </div>

             <div className="space-y-4">
               <h3 className="font-semibold text-slate-900 border-b border-slate-100 pb-2 uppercase text-xs tracking-wider">Dimensions</h3>
               <div className="grid grid-cols-2 gap-y-2">
                 <div className="text-slate-500">Gross Area</div>
                 <div className="font-medium text-slate-800">{extended.size.gross ? `${extended.size.gross.toLocaleString()} sqft` : '-'}</div>
                 <div className="text-slate-500">Ground Floor</div>
                 <div className="font-medium text-slate-800">{extended.size.groundFloor ? `${extended.size.groundFloor.toLocaleString()} sqft` : '-'}</div>
                 <div className="text-slate-500">Living Area</div>
                 <div className="font-medium text-slate-800">{extended.size.living ? `${extended.size.living.toLocaleString()} sqft` : '-'}</div>
               </div>
             </div>
          </div>
        )}
      </div>

      {/* Collapsible Open Mortgage Liens Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <button
            onClick={() => handleToggleTransactions(!isOpenMortgageLiensOpen, setIsOpenMortgageLiensOpen)}
            className="w-full px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50 hover:bg-slate-100 transition-colors"
        >
            <div className="flex items-center space-x-2">
                <ShieldCheck className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">Open Mortgage Liens</h2>
            </div>
            {isOpenMortgageLiensOpen ? <ChevronUp className="h-5 w-5 text-slate-500" /> : <ChevronDown className="h-5 w-5 text-slate-500" />}
        </button>
        
        {isOpenMortgageLiensOpen && (
            <div className="p-6 animate-fade-in">
                {loadingTransactions ? (
                    <div className="flex justify-center py-6 text-slate-500">
                        <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading mortgage details...
                    </div>
                ) : (
                    <>
                        {(!property.meta?.transactionDataAvailable && openLiens.length === 0) && (
                            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                                <div className="flex items-center space-x-3 text-amber-900 mb-1">
                                    <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
                                    <span className="font-semibold">Mortgage & Transaction History Unavailable</span>
                                </div>
                                <p className="text-amber-800 text-sm ml-8">
                                    We could not retrieve specific lien details for this property at this time.
                                </p>
                            </div>
                        )}

                        {openLiens.length === 0 && property.meta?.transactionDataAvailable && (
                            <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center space-x-3 text-slate-600 text-sm">
                                <AlertCircle className="h-5 w-5 text-slate-400 flex-shrink-0" />
                                <p>No active mortgage liens were detected. The fields below are displayed for reference purposes.</p>
                            </div>
                        )}
                        
                        <div className="grid gap-6 md:grid-cols-2">
                            {(openLiens.length > 0 ? openLiens : [null]).map((lien, index) => (
                                <div key={lien ? lien.id : 'placeholder'} className={`border border-slate-200 rounded-lg bg-white shadow-sm hover:shadow-md transition-shadow group overflow-hidden ${!lien ? 'opacity-70' : ''}`}>
                                    <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-col space-y-3">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center space-x-2">
                                                <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${
                                                    lien?.lienPosition === 1 
                                                    ? 'bg-blue-50 text-blue-700 border-blue-100' 
                                                    : (lien ? 'bg-indigo-50 text-indigo-700 border-indigo-100' : 'bg-slate-100 text-slate-500 border-slate-200')
                                                }`}>
                                                    {lien?.lienPosition ? `${lien.lienPosition}${getOrdinalSuffix(lien.lienPosition)} Position` : 'Primary Position (N/A)'}
                                                </span>
                                                <div className="flex items-center space-x-1 text-xs text-slate-500 font-medium">
                                                    <Calendar className="h-3 w-3" />
                                                    <span>Recorded Date: {lien?.recordingDate || '--'}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-0.5">Original Loan Amount</div>
                                            <div className="text-2xl font-bold text-slate-900 tracking-tight">
                                                {lien ? `$${lien.originalAmount.toLocaleString()}` : '--'}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-5 space-y-4">
                                        <div>
                                            <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Owner / Lender</div>
                                            <div className="font-semibold text-slate-800 text-sm leading-snug">
                                                {lien?.lenderOrBuyerName || '--'}
                                            </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-3 gap-3 pt-2">
                                            <div className="bg-slate-50 rounded p-2 border border-slate-100">
                                                <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">Loan Type</div>
                                                <div className="text-sm font-semibold text-slate-700 truncate" title={lien?.loanType}>
                                                    {lien?.loanType || '--'}
                                                </div>
                                            </div>
                                            <div className="bg-slate-50 rounded p-2 border border-slate-100">
                                                <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">Interest Rate Type</div>
                                                <div className="text-sm font-semibold text-slate-700 truncate" title={lien?.interestRateMode}>
                                                    {lien?.interestRateMode || '--'}
                                                </div>
                                            </div>
                                            <div className="bg-slate-50 rounded p-2 border border-slate-100">
                                                <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">Term</div>
                                                <div className="text-sm font-semibold text-slate-700 truncate" title={lien?.term}>
                                                    {lien?.term || '--'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        )}
      </div>

      {/* Collapsible View all Liens and Sale History */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <button
            onClick={() => handleToggleTransactions(!isAllLiensOpen, setIsAllLiensOpen)}
            className="w-full px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50 hover:bg-slate-100 transition-colors"
        >
          <div className="flex items-center space-x-2">
            <Activity className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">View all Liens and Sale History</h2>
          </div>
          {isAllLiensOpen ? <ChevronUp className="h-5 w-5 text-slate-500" /> : <ChevronDown className="h-5 w-5 text-slate-500" />}
        </button>
        {isAllLiensOpen && (
            <div className="overflow-x-auto animate-fade-in">
              {loadingTransactions ? (
                   <div className="flex justify-center py-6 text-slate-500 bg-white">
                        <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading full history...
                   </div>
              ) : (
                <table className="w-full table-fixed text-left text-sm text-slate-600">
                    <thead className="bg-slate-50 text-slate-900 font-semibold uppercase text-xs tracking-wider">
                    <tr>
                        <th className="w-1/6 px-6 py-4 whitespace-nowrap">Recording Date</th>
                        <th className="w-1/6 px-6 py-4 whitespace-nowrap">Event / Status</th>
                        <th className="w-1/6 px-6 py-4 text-center whitespace-nowrap">Lien Position</th>
                        <th className="w-1/6 px-6 py-4 text-right whitespace-nowrap">Amount</th>
                        <th className="w-1/6 px-6 py-4 whitespace-nowrap">Lender / Buyer</th>
                        <th className="w-1/6 px-6 py-4 whitespace-nowrap">Loan Details</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                    {sortedTransactionHistory.slice(0, 8).map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-900 truncate">{item.recordingDate}</td>
                        <td className="px-6 py-4 truncate">
                            <div className="flex flex-col">
                                <div className="flex items-center space-x-2 truncate">
                                <button 
                                        className="text-blue-600 hover:text-blue-800 hover:underline font-bold text-left w-fit max-w-full truncate"
                                        onClick={() => console.log('Doc view placeholder', item.id)}
                                        title={item.documentType}
                                    >
                                        <span className="truncate">{item.documentType}</span>
                                </button>
                                {/* Badge for Sale vs Mortgage */}
                                {item.eventCategory === 'Sale' && (
                                    <span className="flex-shrink-0 px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-bold border border-blue-100">SALE</span>
                                )}
                                </div>
                                
                                <div className="flex items-center space-x-1 mt-1">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide w-fit
                                        ${item.status === 'Open' ? 'bg-emerald-100 text-emerald-800' : 
                                        item.status === 'Sold' ? 'bg-indigo-100 text-indigo-800' :
                                        item.status === 'Released' ? 'bg-slate-100 text-slate-500' : 
                                        item.status === 'Foreclosed' ? 'bg-red-100 text-red-800' :
                                        'bg-yellow-100 text-yellow-800'}`}>
                                        {item.status}
                                    </span>
                                </div>
                            </div>
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                            {item.lienPosition ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold text-xs">
                                    {item.lienPosition}
                                </span>
                            ) : (
                                <span className="text-slate-300">-</span>
                            )}
                        </td>
                        <td className="px-6 py-4 text-right font-medium text-slate-900 whitespace-nowrap">
                            {item.originalAmount > 0 ? `$${item.originalAmount.toLocaleString()}` : '-'}
                        </td>
                        <td className="px-6 py-4 truncate">
                            <div className="truncate" title={item.lenderOrBuyerName || 'Unknown'}>{item.lenderOrBuyerName || 'Unknown'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap truncate">
                            <div title={formatLoanDetails(item)}>{formatLoanDetails(item)}</div>
                        </td>
                        </tr>
                    ))}
                    {sortedTransactionHistory.length === 0 && (
                        <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                            {property.meta?.transactionDataAvailable ? 'No transaction history available.' : 'Transaction history restricted by API Key.'}
                        </td>
                        </tr>
                    )}
                    </tbody>
                </table>
              )}
            </div>
        )}
      </div>

      {/* Collapsible Tax History */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <button
            onClick={() => handleToggleTax(!isTaxHistoryOpen)}
            className="w-full px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50 hover:bg-slate-100 transition-colors"
        >
          <div className="flex items-center space-x-2">
            <DollarSign className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-slate-900">Tax Assessment History</h2>
          </div>
          {isTaxHistoryOpen ? <ChevronUp className="h-5 w-5 text-slate-500" /> : <ChevronDown className="h-5 w-5 text-slate-500" />}
        </button>
        {isTaxHistoryOpen && (
            <div className="overflow-x-auto animate-fade-in">
              {loadingTax ? (
                   <div className="flex justify-center py-6 text-slate-500 bg-white">
                        <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading tax records...
                   </div>
              ) : (
                <table className="w-full text-left text-sm text-slate-600">
                    <thead className="bg-slate-50 text-slate-900 font-semibold uppercase text-xs">
                    <tr>
                        <th className="px-6 py-4">Tax Year</th>
                        <th className="px-6 py-4 text-right">Land Value</th>
                        <th className="px-6 py-4 text-right">Improvement Value</th>
                        <th className="px-6 py-4 text-right">Total Assessed</th>
                        <th className="px-6 py-4 text-right">Tax Amount</th>
                        <th className="px-6 py-4 text-center">Status</th>
                        <th className="px-6 py-4 text-center">Documents</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                    {property.taxHistory.map((record) => (
                        <tr key={record.year} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-900">{record.year}</td>
                        <td className="px-6 py-4 text-right">${record.assessedLandValue.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">${record.assessedImprovementValue.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right font-medium text-slate-900">${record.totalAssessedValue.toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">${record.taxAmount.toLocaleString()}</td>
                        <td className="px-6 py-4 text-center">
                            <div className={`inline-flex items-center space-x-1 ${record.status === 'Paid' ? 'text-green-600' : 'text-red-600 font-bold'}`}>
                                {record.status === 'Paid' ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                                <span>{record.status}</span>
                            </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                            {record.documents.length > 0 ? (
                            <button className="text-blue-600 hover:text-blue-800 transition-colors inline-flex items-center space-x-1">
                                <File className="h-4 w-4" />
                                <span className="underline">View</span>
                            </button>
                            ) : (
                            <span className="text-slate-300">-</span>
                            )}
                        </td>
                        </tr>
                    ))}
                    {property.taxHistory.length === 0 && (
                        <tr>
                        <td colSpan={7} className="px-6 py-8 text-center text-slate-400">
                            No tax history available or permissions restricted.
                        </td>
                        </tr>
                    )}
                    </tbody>
                </table>
              )}
            </div>
        )}
      </div>

      {/* Gemini AI Document Assistant Section */}
      <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-xl border border-indigo-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <FileSearch className="h-6 w-6 text-indigo-600" />
            <h2 className="text-xl font-bold text-indigo-900">AI Document Assistant</h2>
          </div>
          {!aiAnalysis && (
            <button 
              onClick={handleFindDocSources}
              disabled={analyzing}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-70 flex items-center space-x-2"
            >
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{analyzing ? 'Searching...' : 'Start AI Search'}</span>
            </button>
          )}
        </div>
        
        {aiAnalysis ? (
           <AiResponseDisplay content={aiAnalysis} propertyId={property.id} />
        ) : (
          <p className="text-indigo-700/70 text-sm">
            Let Gemini generate targeted search queries to help you find official county records and documents for this property.
          </p>
        )}
      </div>
    </div>
  );
};

export default PropertyDetailPage;