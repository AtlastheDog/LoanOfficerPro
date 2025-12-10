import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Home, FileText, DollarSign, Activity, AlertCircle, CheckCircle, File, Sparkles, Loader2, AlertTriangle, TrendingUp, ChevronDown, ChevronUp, Landmark, ExternalLink } from 'lucide-react';
import { getPropertyDetail } from '../services/attomService';
import { analyzePropertyRisks } from '../services/geminiService';
import { Property, AVMHistoryRecord } from '../types';

const PropertyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [isHomeDetailsOpen, setIsHomeDetailsOpen] = useState(false);

  useEffect(() => {
    const fetchProperty = async () => {
      if (id) {
        setLoading(true);
        setError(null);
        try {
          const data = await getPropertyDetail(parseInt(id, 10));
          setProperty(data);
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

  const handleRunAiAnalysis = async () => {
    if (!property) return;
    setAnalyzing(true);
    try {
      const analysis = await analyzePropertyRisks(property);
      setAiAnalysis(analysis);
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzing(false);
    }
  };

  // Sort transaction history by date descending (youngest first)
  const sortedTransactionHistory = useMemo(() => {
    if (!property) return [];
    return [...property.transactionHistory].sort((a, b) => {
      const dateA = new Date(a.recordingDate).getTime();
      const dateB = new Date(b.recordingDate).getTime();
      return dateB - dateA; // Descending
    });
  }, [property]);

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

  if (!property) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-slate-700">Property Not Found</h2>
        <Link to="/" className="text-blue-600 hover:underline mt-4 inline-block">Return to Search</Link>
      </div>
    );
  }

  const { extended } = property;

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header / Navigation */}
      <div>
        <Link to="/" className="inline-flex items-center text-slate-500 hover:text-blue-600 transition-colors mb-4">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Search
        </Link>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 md:p-8">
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
              <div className="text-xl font-semibold text-slate-800">{property.lienSummary.totalCount}</div>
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

      {/* Gemini AI Analysis Section */}
      <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-xl border border-indigo-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-6 w-6 text-indigo-600" />
            <h2 className="text-xl font-bold text-indigo-900">AI Underwriting Assistant</h2>
          </div>
          {!aiAnalysis && (
            <button 
              onClick={handleRunAiAnalysis}
              disabled={analyzing}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-70 flex items-center space-x-2"
            >
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{analyzing ? 'Analyzing...' : 'Generate Risk Analysis'}</span>
            </button>
          )}
        </div>
        
        {aiAnalysis ? (
           <div className="prose prose-indigo max-w-none bg-white p-6 rounded-lg border border-indigo-100 shadow-sm">
             <div className="whitespace-pre-line text-slate-800 leading-relaxed">
               {aiAnalysis}
             </div>
           </div>
        ) : (
          <p className="text-indigo-700/70 text-sm">
            Click the button above to have Gemini analyze the mortgage and tax history for risks and opportunities.
          </p>
        )}
      </div>

      {/* Valuation History Chart */}
      {property.avmHistory.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
           <div className="px-6 py-5 border-b border-slate-200 flex items-center space-x-2 bg-slate-50/50">
             <TrendingUp className="h-5 w-5 text-purple-600" />
             <h2 className="text-lg font-bold text-slate-900">Valuation History</h2>
           </div>
           <div className="p-6">
              <ValuationChart history={property.avmHistory} />
           </div>
        </div>
      )}

      {/* Mortgage & Transaction History */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center space-x-2 bg-slate-50/50">
          <Activity className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900">Mortgage & Transaction History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-900 font-semibold uppercase text-xs tracking-wider">
              <tr>
                <th className="w-1/6 px-6 py-4 whitespace-nowrap">Recording Date</th>
                <th className="w-1/6 px-6 py-4 whitespace-nowrap">Doc/Reason</th>
                <th className="w-1/6 px-6 py-4 text-center whitespace-nowrap">Position</th>
                <th className="w-1/6 px-6 py-4 text-right whitespace-nowrap">Amount</th>
                <th className="w-1/6 px-6 py-4 whitespace-nowrap">Lender / Buyer</th>
                <th className="w-1/6 px-6 py-4 whitespace-nowrap">Term / Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedTransactionHistory.map((item) => (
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
                    <div>{item.term || item.loanType || '-'}</div>
                  </td>
                </tr>
              ))}
              {sortedTransactionHistory.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    No transaction history available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tax History */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center space-x-2 bg-slate-50/50">
          <DollarSign className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-900">Tax Assessment History</h2>
        </div>
        <div className="overflow-x-auto">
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
            <tbody className="divide-y divide-slate-100">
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
        </div>
      </div>
    </div>
  );
};

// --- Custom Valuation Chart Component ---

const ValuationChart: React.FC<{ history: AVMHistoryRecord[] }> = ({ history }) => {
    // 1. Sort history by date (ascending)
    const sortedData = useMemo(() => {
        return [...history]
          .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())
          .filter(h => h.amount.value > 0); // Remove zero values
    }, [history]);

    if (sortedData.length < 2) {
        return <div className="text-center py-10 text-slate-400">Not enough data to chart.</div>;
    }

    // 2. Determine bounds
    const width = 800;
    const height = 300;
    const padding = 40;

    const values = sortedData.map(d => d.amount.value);
    const minValue = Math.min(...values) * 0.95; // 5% buffer
    const maxValue = Math.max(...values) * 1.05;

    // Helper to map coordinates
    const getX = (index: number) => {
        return padding + (index / (sortedData.length - 1)) * (width - 2 * padding);
    };

    const getY = (value: number) => {
        const range = maxValue - minValue;
        return height - padding - ((value - minValue) / range) * (height - 2 * padding);
    };

    // 3. Create Path
    const points = sortedData.map((d, i) => `${getX(i)},${getY(d.amount.value)}`).join(' ');

    return (
        <div className="w-full overflow-x-auto">
            <div className="min-w-[800px]">
                <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="font-sans text-xs">
                    {/* Gradients */}
                    <defs>
                        <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.2"/>
                            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0"/>
                        </linearGradient>
                    </defs>

                    {/* Grid Lines (Y-Axis) */}
                    {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                         const val = minValue + (maxValue - minValue) * tick;
                         const y = getY(val);
                         return (
                            <g key={tick}>
                                <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
                                <text x={padding - 10} y={y + 4} textAnchor="end" fill="#94a3b8">
                                    ${(val / 1000).toFixed(0)}k
                                </text>
                            </g>
                         );
                    })}

                    {/* Area Fill */}
                    <path 
                        d={`M${points.split(' ')[0].split(',')[0]},${height - padding} L${points} L${points.split(' ').pop()?.split(',')[0]},${height - padding} Z`} 
                        fill="url(#chartGradient)" 
                    />

                    {/* Line */}
                    <polyline points={points} fill="none" stroke="#7c3aed" strokeWidth="2.5" />

                    {/* Dates (X-Axis) - Show sparse labels */}
                    {sortedData.map((d, i) => {
                        // Show every ~nth label to avoid crowding
                        const interval = Math.ceil(sortedData.length / 6);
                        if (i % interval === 0 || i === sortedData.length - 1) {
                            return (
                                <text key={i} x={getX(i)} y={height - 10} textAnchor="middle" fill="#64748b">
                                    {new Date(d.eventDate).toLocaleDateString(undefined, { month: 'short', year: '2-digit' })}
                                </text>
                            );
                        }
                        return null;
                    })}

                    {/* Interactive Points / Tooltip simulation (just visible points for now) */}
                    {sortedData.map((d, i) => (
                        <circle 
                            key={i} 
                            cx={getX(i)} 
                            cy={getY(d.amount.value)} 
                            r="3" 
                            fill="white" 
                            stroke="#7c3aed" 
                            strokeWidth="2"
                            className="hover:r-5 transition-all cursor-crosshair"
                        >
                            <title>${d.amount.value.toLocaleString()} on {new Date(d.eventDate).toLocaleDateString()}</title>
                        </circle>
                    ))}
                </svg>
            </div>
        </div>
    );
};

export default PropertyDetailPage;
