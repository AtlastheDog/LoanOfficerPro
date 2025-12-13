
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, DollarSign, Activity, AlertCircle, CheckCircle, File, Loader2, AlertTriangle, ChevronDown, ChevronUp, ShieldCheck, Calendar, User, Landmark } from 'lucide-react';
import { getPropertyProfile, getPropertyTax, getPropertyTransactions } from '../services/attomService';
import { Property, TransactionEvent } from '../types';

const PropertyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Accordion States
  const [isOpenMortgageLiensOpen, setIsOpenMortgageLiensOpen] = useState(true);
  const [isAllLiensOpen, setIsAllLiensOpen] = useState(false);
  const [isTaxHistoryOpen, setIsTaxHistoryOpen] = useState(false);

  // Lazy Loading States
  const [historyDataLoaded, setHistoryDataLoaded] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [taxLoaded, setTaxLoaded] = useState(false);
  const [loadingTax, setLoadingTax] = useState(false);

  useEffect(() => {
    const fetchProperty = async () => {
      if (id) {
        setLoading(true);
        setError(null);
        try {
          const data = await getPropertyProfile(parseInt(id, 10));
          setProperty(data);
          // Note: Full transaction history is NOT loaded yet.
          // Open Mortgage details (concurrents) are loaded via profile data.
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

  const handleToggleTransactions = (isOpenNow: boolean) => {
    setIsOpenMortgageLiensOpen(isOpenNow);
  };

  const handleToggleAllLiens = async (isOpenNow: boolean) => {
      setIsAllLiensOpen(isOpenNow);
      // Fetch transaction history only if opening and not yet loaded
      if (isOpenNow && !historyDataLoaded && property && !loadingHistory) {
          setLoadingHistory(true);
          try {
              const data = await getPropertyTransactions(property.id);
              
              setProperty(prev => {
                  if (!prev) return null;
                  return { 
                      ...prev, 
                      transactionHistory: data.transactionHistory,
                      // We can optionally update lienSummary here if transaction history provides better count
                      lienSummary: data.lienSummary.totalCount > prev.lienSummary.totalCount ? data.lienSummary : prev.lienSummary,
                      meta: { ...prev.meta, transactionDataAvailable: data.meta.transactionDataAvailable }
                  };
              });
              setHistoryDataLoaded(true);
          } catch(e) {
              console.error("Failed to load transactions", e);
          } finally {
              setLoadingHistory(false);
          }
      }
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

  const mortgageDetails = useMemo(() => {
      if (!property) return [];
      return property.mortgageDetails || [];
  }, [property]);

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
  
  const formatTerm = (months: number) => {
      if (!months) return '--';
      const years = (months / 12).toFixed(1);
      return `${months} months (${years} years)`;
  };

  const formatDate = (dateStr: string) => {
      if (!dateStr || dateStr === 'N/A') return '--';
      // Expecting YYYY-MM-DD
      const [year, month, day] = dateStr.split('-');
      if (year && month && day) {
          return `${month}/${day}/${year}`;
      }
      return dateStr;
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

  const { lastSale, taxInfo } = property;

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
              
              <div className="flex flex-wrap items-center gap-3 mt-5">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100">
                      <span className="text-blue-500 mr-1.5 font-normal">APN:</span> {property.apn}
                  </span>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100">
                      <span className="text-blue-500 mr-1.5 font-normal">Owner:</span> {property.owner.name}
                  </span>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100 capitalize">
                      {property.details.propertyType}
                  </span>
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
            <div className={`p-4 rounded-lg transition-colors ${property.lienSummary.totalCount > 1 ? 'bg-blue-50 border border-blue-100' : 'bg-slate-50'}`}>
              <div className={`text-xs font-bold uppercase ${property.lienSummary.totalCount > 1 ? 'text-blue-600' : 'text-slate-400'}`}>Open Mortgages</div>
              <div className={`text-xl font-semibold ${property.lienSummary.totalCount > 1 ? 'text-blue-900' : 'text-slate-800'}`}>
                  {property.lienSummary.totalCount}
              </div>
            </div>
          </div>
          
          {/* New Highlight Section for Last Sale and Tax Info */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
               {/* Last Sale Highlight */}
               <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm relative overflow-hidden group">
                   <div className="flex items-center space-x-2 mb-4 border-b border-slate-100 pb-3">
                       <div className="p-1.5 bg-emerald-50 rounded text-emerald-600">
                           <DollarSign className="h-4 w-4" />
                       </div>
                       <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wide">Last Sale Information</h3>
                   </div>
               
                   {lastSale ? (
                       <div className="grid grid-cols-2 gap-6">
                           <div>
                               <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Sale Amount</p>
                               <p className="text-2xl font-bold text-slate-900">${lastSale.amount.toLocaleString()}</p>
                           </div>
                           <div>
                               <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Transaction Type</p>
                               <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                   {lastSale.type}
                               </span>
                           </div>
                           <div>
                               <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Recording Date</p>
                               <div className="flex items-center text-slate-700 font-medium">
                                   <Calendar className="h-4 w-4 mr-2 text-slate-400" />
                                   {formatDate(lastSale.date)}
                               </div>
                           </div>
                           <div>
                               <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Seller Name</p>
                               <div className="flex items-center text-slate-700 font-medium truncate" title={lastSale.sellerName}>
                                   <User className="h-4 w-4 mr-2 text-slate-400" />
                                   <span className="truncate">{lastSale.sellerName || 'Unknown'}</span>
                               </div>
                           </div>
                       </div>
                   ) : (
                       <div className="flex flex-col items-center justify-center py-6 text-center">
                           <p className="text-slate-400 font-medium">No prior sale information available.</p>
                       </div>
                   )}
               </div>
               
               {/* Tax Information Highlight */}
               <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm relative overflow-hidden group">
                   <div className="flex items-center space-x-2 mb-4 border-b border-slate-100 pb-3">
                       <div className="p-1.5 bg-blue-50 rounded text-blue-600">
                           <Landmark className="h-4 w-4" />
                       </div>
                       <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wide">Tax Information</h3>
                   </div>
               
                   <div className="grid grid-cols-2 gap-6">
                       <div>
                           <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Recent Tax Amount</p>
                           <p className="text-2xl font-bold text-slate-900">
                               {taxInfo.recentTaxAmount > 0 ? `$${taxInfo.recentTaxAmount.toLocaleString()}` : 'N/A'}
                           </p>
                           <div className="mt-1 flex items-center text-xs text-slate-500 font-medium">
                               <span>Tax Year: {taxInfo.recentTaxYear || 'N/A'}</span>
                           </div>
                       </div>
                       
                       <div>
                           <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Delinquency Status</p>
                           {taxInfo.delinquentYear ? (
                               <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-red-50 text-red-700 border border-red-100 mt-1">
                                   <AlertCircle className="h-3 w-3 mr-1.5" />
                                   <span>Delinquent ({taxInfo.delinquentYear})</span>
                               </div>
                           ) : (
                               <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-green-50 text-green-700 border border-green-100 mt-1">
                                   <CheckCircle className="h-3 w-3 mr-1.5" />
                                   <span>No Recorded Delinquencies</span>
                               </div>
                           )}
                       </div>

                       <div className="col-span-2 mt-1">
                           <p className="text-xs text-slate-500 uppercase font-semibold mb-2 flex items-center justify-between">
                               <span>Landshare of Assessed Value</span>
                               <span className="text-slate-900 font-bold">{(taxInfo.landShare * 100).toFixed(1)}%</span>
                           </p>
                           <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                                <div 
                                    className="h-2.5 bg-blue-600 rounded-full transition-all duration-1000" 
                                    style={{ width: `${taxInfo.landShare * 100}%` }}
                                ></div>
                           </div>
                           <div className="flex justify-between mt-1 text-[10px] text-slate-400">
                                <span>Land: ${taxInfo.assessedLandValue.toLocaleString()}</span>
                                <span>Total: ${taxInfo.totalAssessedValue.toLocaleString()}</span>
                           </div>
                       </div>
                   </div>
               </div>
          </div>
        </div>
      </div>

      {/* Collapsible Open Mortgages Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <button
            onClick={() => handleToggleTransactions(!isOpenMortgageLiensOpen)}
            className="w-full px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50 hover:bg-slate-100 transition-colors"
        >
            <div className="flex items-center space-x-2">
                <ShieldCheck className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">Open Mortgages</h2>
            </div>
            {isOpenMortgageLiensOpen ? <ChevronUp className="h-5 w-5 text-slate-500" /> : <ChevronDown className="h-5 w-5 text-slate-500" />}
        </button>
        
        {isOpenMortgageLiensOpen && (
            <div className="p-6 animate-fade-in">
                {/* Mortgage Details are populated from Profile Data, no loading state needed unless profile is loading (handled globally) */}
                <div className="grid gap-6 md:grid-cols-2">
                    {(mortgageDetails.length > 0 ? mortgageDetails : [null]).map((lien, index) => (
                        <div key={lien ? `${lien.position}-${index}` : 'placeholder'} className={`border border-slate-200 rounded-lg bg-white shadow-sm hover:shadow-md transition-shadow group overflow-hidden ${!lien ? 'opacity-70' : ''}`}>
                            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-col space-y-3">
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center space-x-2">
                                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${
                                            lien?.position === 1 
                                            ? 'bg-blue-50 text-blue-700 border-blue-100' 
                                            : (lien ? 'bg-sky-50 text-sky-700 border-sky-100' : 'bg-slate-100 text-slate-500 border-slate-200')
                                        }`}>
                                            {lien?.position ? `${lien.position}${getOrdinalSuffix(lien.position)} Position` : 'Primary Position (N/A)'}
                                        </span>
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-0.5">Original Loan Amount</div>
                                    <div className="text-2xl font-bold text-slate-900 tracking-tight">
                                        {lien ? `$${lien.amount.toLocaleString()}` : '--'}
                                    </div>
                                </div>
                            </div>

                            <div className="p-5 space-y-4">
                                <div>
                                    <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold mb-1">Recorded Date</div>
                                    <div className="font-semibold text-slate-800 text-sm leading-snug">
                                        {formatDate(lien?.recordingDate || '')}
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
                                        <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">Due Date</div>
                                        <div className="text-sm font-semibold text-slate-700 truncate" title={formatDate(lien?.dueDate || '')}>
                                            {formatDate(lien?.dueDate || '')}
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 rounded p-2 border border-slate-100">
                                        <div className="text-[10px] text-slate-400 uppercase font-bold mb-1">Term</div>
                                        <div className="text-sm font-semibold text-slate-700 truncate" title={formatTerm(lien?.termMonths || 0)}>
                                            {formatTerm(lien?.termMonths || 0)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                    
                    {mortgageDetails.length === 0 && (
                        <div className="col-span-2 text-center py-6 text-slate-500 bg-slate-50 rounded-lg border border-slate-200 border-dashed">
                            No open mortgages found in property profile.
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>

      {/* Collapsible View all Liens and Sale History */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <button
            onClick={() => handleToggleAllLiens(!isAllLiensOpen)}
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
              {loadingHistory ? (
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
                                        ${item.status === 'Open' ? 'bg-blue-100 text-blue-800' : 
                                        item.status === 'Sold' ? 'bg-emerald-100 text-emerald-800' :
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
                            {property.meta?.transactionDataAvailable ? 'No transaction history available.' : 'Full transaction history has not been loaded.'}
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
    </div>
  );
};

export default PropertyDetailPage;
