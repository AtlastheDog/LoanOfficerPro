
import { Property, SearchCriteria, TransactionEvent, TaxRecord, AVMHistoryRecord, LienSummary, ActiveMortgage, DetailedMortgage } from '../types';
import { authService } from './authService';
import { CONFIG } from '../config';
import { api } from "./api";

// --- Constants for Address Parsing ---
const US_STATES = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  'DC'
]);

const STREET_SUFFIXES = [
  'ALLEE', 'ALLEY', 'ALLY', 'ALY', 'ANEX', 'ANNEX', 'ANNX', 'ANX', 'ARC', 'ARCADE', 'AV', 'AVE', 'AVENUE', 
  'BAYOO', 'BAYOU', 'BCH', 'BEACH', 'BEND', 'BLF', 'BLUF', 'BLUFF', 'BLVD', 'BOULEVARD', 
  'BR', 'BRNCH', 'BRANCH', 'BRDGE', 'BRG', 'BRIDGE', 'BRK', 'BROOK', 
  'BYP', 'BYPASS', 'CP', 'CMP', 'CAMP', 'CYN', 'CANYON', 'CPE', 'CAPE', 'CSWY', 'CAUSEWAY', 
  'CTR', 'CENTER', 'CIR', 'CIRCL', 'CIRCLE', 'CLF', 'CLIFF', 'CLB', 'CLUB', 'CMN', 'COMMON', 
  'COR', 'CORNER', 'CT', 'COURT', 'CV', 'COVE', 'CRK', 'CREEK', 'CRES', 'CRESCENT', 'CRSS', 'CREST', 
  'XING', 'CROSSING', 'XRD', 'CROSSROAD', 'CURV', 'CURVE', 'DL', 'DALE', 'DM', 'DAM', 'DV', 'DIV', 'DIVIDE', 
  'DR', 'DRIV', 'DRIVE', 'EST', 'ESTATE', 'EXPY', 'EXPRESSWAY', 'EXT', 'EXTENSION', 'FALL', 'FALLS', 
  'FRY', 'FERRY', 'FLD', 'FIELD', 'FLT', 'FLAT', 'FRD', 'FORD', 'FRST', 'FOREST', 'FORG', 'FORGE', 'FRK', 'FORK', 
  'FT', 'FORT', 'FWY', 'FREEWAY', 'GDN', 'GARDEN', 'GTWAY', 'GATEWAY', 'GLN', 'GLEN', 'GRN', 'GREEN', 
  'GRV', 'GROVE', 'HBR', 'HARBOR', 'HVN', 'HAVEN', 'HTS', 'HEIGHTS', 'HWY', 'HIGHWAY', 'HL', 'HILL', 
  'HOLW', 'HOLLOW', 'INLT', 'INLET', 'IS', 'ISLAND', 'ISLE', 'JCT', 'JUNCTION', 'KY', 'KEY', 'KNL', 'KNOLL', 
  'LK', 'LAKE', 'LNDG', 'LANDING', 'LN', 'LANE', 'LGT', 'LIGHT', 'LF', 'LOAF', 'LCK', 'LOCK', 'LDG', 'LODGE', 
  'LOOP', 'MALL', 'MNR', 'MANOR', 'MDW', 'MEADOW', 'MEWS', 'MILL', 'MSN', 'MISSION', 'MT', 'MOUNT', 'MTN', 'MOUNTAIN', 
  'NCK', 'NECK', 'ORCH', 'ORCHARD', 'OVAL', 'OPAS', 'OVERPASS', 'PARK', 'PKWY', 'PARKWAY', 'PASS', 'PSGE', 
  'PATH', 'PIKE', 'PINE', 'PL', 'PLACE', 'PLN', 'PLAIN', 'PLZ', 'PLAZA', 'PT', 'POINT', 'PRT', 'PORT', 
  'PR', 'PRAIRIE', 'RAD', 'RADIAL', 'RAMP', 'RNCH', 'RANCH', 'RPD', 'RAPID', 'RST', 'REST', 'RDG', 'RIDGE', 
  'RIV', 'RIVER', 'RD', 'ROAD', 'RTE', 'ROUTE', 'ROW', 'RUE', 'RUN', 'SHL', 'SHOAL', 'SHR', 'SHORE', 
  'SKWY', 'SKYWAY', 'SPG', 'SPRING', 'SPUR', 'SQ', 'SQUARE', 'STA', 'STATION', 'STRA', 'STRAVENUE', 'STRM', 'STREAM', 
  'ST', 'STREET', 'SMT', 'SUMMIT', 'TER', 'TERRACE', 'TRWY', 'THROUGHWAY', 'TRCE', 'TRACE', 'TRAK', 'TRACK', 
  'TRF', 'TRAFFICWAY', 'TRL', 'TRAIL', 'TRLR', 'TRAILER', 'TUNL', 'TUNNEL', 'TPKE', 'TURNPIKE', 'UPAS', 'UNDERPASS', 
  'UN', 'UNION', 'VLY', 'VALLEY', 'VIA', 'VIADUCT', 'VW', 'VIEW', 'VLG', 'VILLAGE', 'VL', 'VILLE', 'VIS', 'VISTA', 
  'WALK', 'WAY', 'WELL', 'WELLS'
];

// --- HTTP Helper with Caching ---


// Caching Helpers
const getCacheKey = (endpoint: string, params: Record<string, string>) => {
    // Sort keys to ensure consistent cache keys regardless of param order
    const sortedParams = Object.keys(params).sort().reduce((acc, key) => {
        acc[key] = params[key];
        return acc;
    }, {} as Record<string, string>);
    
    return `${CONFIG.CACHE.PREFIX}${endpoint}_${JSON.stringify(sortedParams)}`;
};

const getCachedResponse = (key: string) => {
    if (!CONFIG.CACHE.ENABLED) return null;
    try {
        const cachedItem = localStorage.getItem(key);
        if (!cachedItem) return null;

        const { timestamp, data } = JSON.parse(cachedItem);
        const age = Date.now() - timestamp;
        
        // Check if cache is expired
        if (age > CONFIG.CACHE.DURATION_MS) {
            localStorage.removeItem(key); // Cleanup expired
            return null;
        }
        
        console.debug(`[CACHE HIT] ${key}`);
        return data;
    } catch (e) {
        console.warn('Error reading from cache', e);
        return null;
    }
};

const setCachedResponse = (key: string, data: any) => {
    if (!CONFIG.CACHE.ENABLED || !data) return;
    try {
        const payload = JSON.stringify({
            timestamp: Date.now(),
            data: data
        });
        localStorage.setItem(key, payload);
        
        // Simple eviction strategy: If storage is getting full (naive check), clear old keys
        // (In a real app, you might check storage size or implement LRU)
    } catch (e) {
        console.warn('Cache write failed (likely quota exceeded). Clearing old cache.');
        // If quota exceeded, clear all app cache to make space for new recent items
        try {
            Object.keys(localStorage).forEach(k => {
                if (k.startsWith(CONFIG.CACHE.PREFIX)) localStorage.removeItem(k);
            });
            // Try saving again
             localStorage.setItem(key, JSON.stringify({ timestamp: Date.now(), data: data }));
        } catch(retryErr) {
            console.error('Failed to clear and write cache', retryErr);
        }
    }
};

// --- HTTP Helper with Caching (AUTH + PROXY SAFE) ---

const SESSION_KEY = "loan_officer_pro_session";

const getAuthToken = (): string | null => {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    return parsed?.token || null;
  } catch {
    return null;
  }
};

const fetchPropertySearch = async (params: Record<string, string>) => {
  const cacheKey = getCacheKey("properties_search", params);
  const cached = getCachedResponse(cacheKey);
  if (cached) return cached;

  const allowed = authService.checkAndIncrementUsage();
  if (!allowed) {
    throw new Error(
      "Monthly Request Limit Exceeded. Please contact your administrator for additional credits."
    );
  }

  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) qs.append(k, v);
  });

  // IMPORTANT: see step #2 below about the endpoint path
  const json = await api.get<any>(`/properties/search?${qs.toString()}`);

  setCachedResponse(cacheKey, json);
  return json;
};


const fetchPropertyPage = async (attomId: string) => {
  const cacheKey = getCacheKey("properties_show", { attomId });
  const cached = getCachedResponse(cacheKey);
  if (cached) return cached;

  const allowed = authService.checkAndIncrementUsage();
  if (!allowed) {
    throw new Error(
      "Monthly Request Limit Exceeded. Please contact your administrator for additional credits."
    );
  }

  // Option A endpoint
  const json = await api.get<any>(`/v1/properties/${encodeURIComponent(attomId)}`);

  setCachedResponse(cacheKey, json);
  return json;
};


const fetchAttom = async (
  apiGroup: "property" | "transaction",
  endpoint: string,
  params: Record<string, string>
) => {
  // 1) Cache
  const cacheKey = getCacheKey(`${apiGroup}${endpoint}`, params);
  const cachedData = getCachedResponse(cacheKey);
  if (cachedData) return cachedData;

  // 2) Rate limit (cache miss only)
  const allowed = authService.checkAndIncrementUsage();
  if (!allowed) {
    throw new Error(
      "Monthly Request Limit Exceeded. Please contact your administrator for additional credits."
    );
  }

  // 3) Build URL (proxy-safe)
  // If CONFIG.BACKEND.BASE_URL is "" -> this becomes "/api/v1"
  // If CONFIG.BACKEND.BASE_URL is "http://localhost:3001" -> becomes "http://localhost:3001/api/v1"
  const base = `${CONFIG.BACKEND.BASE_URL}${CONFIG.BACKEND.API_PREFIX}`;

  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) searchParams.append(k, v);
  });

  // IMPORTANT:
  // endpoint should be like "/expandedprofile" (NOT "/property/expandedprofile")
  const url = `${base}/attom/${apiGroup}${endpoint}?${searchParams.toString()}`;

  const token = getAuthToken();

  const headers: HeadersInit = {
    Accept: "application/json",
  };

  // Attach JWT so Rails can authorize
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    if (response.status === 404) return null;

    let errorMsg = response.statusText;
    try {
      const errJson = await response.json();
      errorMsg =
        errJson?.error?.message ||
        errJson?.error ||
        errJson?.message ||
        errorMsg;
    } catch {
      // ignore
    }

    throw new Error(`API Error (${response.status}): ${errorMsg}`);
  }

  const json = await response.json();

  // 4) Save to cache
  setCachedResponse(cacheKey, json);

  return json;
};


const parseSmartAddress = (query: string): { address1: string, address2: string } => {
  const cleanQuery = query.trim();
  if (cleanQuery.includes(',')) {
    const parts = cleanQuery.split(',');
    return {
      address1: parts[0].trim(),
      address2: parts.slice(1).join(',').trim()
    };
  }
  const stateZipRegex = /\s+([A-Za-z]{2})(\s+\d{5}(-\d{4})?)?$/;
  const match = cleanQuery.match(stateZipRegex);
  if (match) {
    const stateCode = match[1].toUpperCase();
    if (US_STATES.has(stateCode)) {
      const splitIndex = match.index!;
      const fullAddress1Candidate = cleanQuery.substring(0, splitIndex).trim();
      const fullAddress2 = cleanQuery.substring(splitIndex).trim();
      const words = fullAddress1Candidate.split(/\s+/);
      let suffixIndex = -1;
      for (let i = words.length - 1; i >= 0; i--) {
        const word = words[i].replace(/[.,]/g, '').toUpperCase();
        if (STREET_SUFFIXES.includes(word)) {
          suffixIndex = i;
          break;
        }
      }
      if (suffixIndex !== -1 && suffixIndex < words.length - 1) {
        const streetPart = words.slice(0, suffixIndex + 1).join(' ');
        const cityPart = words.slice(suffixIndex + 1).join(' ');
        return { address1: streetPart, address2: `${cityPart} ${fullAddress2}` };
      }
      return { address1: fullAddress1Candidate, address2: fullAddress2 };
    }
  }
  return { address1: cleanQuery, address2: '' };
};

// --- Helper Extractors ---

const extractAvm = (sourceObj: any) => {
    if (!sourceObj) return null;
    if (sourceObj.amount && typeof sourceObj.amount === 'object') {
      const val = sourceObj.amount.value ?? sourceObj.amount.Value;
      if (val !== undefined && val !== null) {
        return {
          value: Number(val),
          scr: Number(sourceObj.amount.scr ?? sourceObj.amount.Scr ?? 0),
          low: Number(sourceObj.amount.low ?? sourceObj.amount.Low ?? 0),
          high: Number(sourceObj.amount.high ?? sourceObj.amount.High ?? 0),
          date: sourceObj.eventDate
        };
      }
    }
    if (sourceObj.amount && typeof sourceObj.amount === 'number') {
      return { value: sourceObj.amount, scr: 0, low: 0, high: 0, date: sourceObj.eventDate };
    }
    if ((sourceObj.value !== undefined || sourceObj.Value !== undefined) && typeof (sourceObj.value || sourceObj.Value) === 'number') {
        const val = sourceObj.value ?? sourceObj.Value;
        return { 
          value: Number(val), 
          scr: Number(sourceObj.scr ?? sourceObj.Scr ?? 0), 
          low: 0, 
          high: 0, 
          date: sourceObj.eventDate 
        };
    }
    return null;
};

// --- Logic Extractors for Partial Updates ---

const processTransactions = (
  transactionEventsJson?: any,
  mortgageJson?: any, 
  saleJson?: any
): TransactionEvent[] => {
  const transactionHistory: TransactionEvent[] = [];
  const transactionKeys = new Set<string>();

  const addTransaction = (event: TransactionEvent) => {
    // Deduplicate based on a composite key
    // normalized to lowercase to prevent duplicates from different endpoints
    const key = `${event.recordingDate}-${(event.documentType || '').toLowerCase()}-${event.originalAmount}`;
    if (!transactionKeys.has(key)) {
      transactionHistory.push(event);
      transactionKeys.add(key);
    }
  };

  // 1. /allevents/detail
  const rawTransactionEvents = transactionEventsJson?.property?.[0]?.transactionevent;
  if (rawTransactionEvents && Array.isArray(rawTransactionEvents)) {
      rawTransactionEvents.forEach((event: any, index: number) => {
        const doc = event.document || {};
        const sale = event.sale || {};
        const mortgage = event.mortgage || {};
        const docTypeLower = doc.docTypeDescription?.toLowerCase() || '';

        let eventCategory: 'Sale' | 'Mortgage' | null = null;
        
        if (event.eventType === 'Sale' || (sale.saleAmt > 0 && !mortgage.loanAmt)) {
            eventCategory = 'Sale';
        } else if (event.eventType === 'Mortgage' || mortgage.loanAmt > 0 || docTypeLower.includes('deed of trust') || docTypeLower.includes('release') || docTypeLower.includes('reconveyance') || docTypeLower.includes('foreclosure') || docTypeLower.includes('notice of default')) {
            eventCategory = 'Mortgage';
        } else if (docTypeLower.includes('deed')) {
            eventCategory = 'Sale';
        }

        if (eventCategory) {
            let status = 'Open';
            if (eventCategory === 'Sale') status = 'Sold';
            if (docTypeLower.includes('release') || docTypeLower.includes('reconveyance')) status = 'Released';
            else if (docTypeLower.includes('foreclosure')) status = 'Foreclosed';
            
            const amount = sale.saleAmt ?? mortgage.loanAmt ?? 0;

            addTransaction({
                id: `txn-${index}`,
                recordingDate: doc.recDate || event.eventDate || 'N/A',
                documentType: doc.docTypeDescription || 'Transaction',
                originalAmount: amount,
                eventCategory,
                lenderOrBuyerName: eventCategory === 'Sale' ? (sale.buyer?.fullName || 'Unknown Buyer') : (mortgage.lenderName || 'Unknown Lender'),
                sellerName: sale.seller?.fullName,
                status: status,
                loanType: mortgage.loanTypeDescription,
                lienPosition: mortgage.lienPosition,
                term: mortgage.term,
                interestRateMode: mortgage.interestRateMode,
            });
        }
      });
  }
  
  // 2. /property/mortgage
  const rawMortgages = mortgageJson?.property?.[0]?.mortgage?.history || [];
  if (Array.isArray(rawMortgages)) {
      rawMortgages.forEach((m: any, index: number) => {
          addTransaction({
              id: `mtg-${index}`, recordingDate: m.recordingDate || 'N/A', documentType: m.documentType || 'Mortgage',
              lienPosition: m.lienPosition || 1, originalAmount: m.amount || 0, loanType: m.loanType || 'Conventional',
              lenderOrBuyerName: m.lenderName || 'Unknown Lender', term: m.term || '', interestRate: m.interestRate,
              interestRateMode: m.interestRateMode,
              status: (m.status || 'Open'), documentNumber: m.documentNumber, eventCategory: 'Mortgage'
          });
      });
  }
  
  // 3. /sales/history
  const rawSales = saleJson?.property?.[0]?.sale?.history || [];
  if (Array.isArray(rawSales)) {
      rawSales.forEach((s: any, index: number) => {
          addTransaction({
              id: `sale-${index}`, recordingDate: s.saleRecDate || s.saleTransDate || 'N/A', documentType: s.documentType || 'Sale/Transfer',
              originalAmount: s.amount?.saleAmt || s.saleAmount || 0,
              lenderOrBuyerName: s.buyer?.[0]?.fullName || s.buyer?.fullName || 'Unknown Buyer',
              sellerName: s.seller?.[0]?.fullName || s.seller?.fullName || '', status: 'Sold', eventCategory: 'Sale'
          });
      });
  }

  return transactionHistory;
};

// --- Main Mapper ---

const mapAttomResponseToProperty = (
  detailJson: any, 
  avmJson?: any, 
  // Optional historical data - if undefined, returns empty arrays
  mortgageJson?: any, 
  taxJson?: any,
  avmHistoryJson?: any, 
  saleJson?: any,
  transactionEventsJson?: any,
  transactionDataAvailable: boolean = false
): Property => {
  const p = detailJson?.property?.[0];
  if (!p) throw new Error("No property data found in response.");

  const id = p.identifier?.attomId || 0;
  const address = p.address || {};
  const assessment = p.assessment || {};
  const building = p.building || {};
  const summary = p.summary || {};
  const rooms = building.rooms || {};
  const size = building.size || {};
  const lot = p.lot || {};
  
  const utilities = p.utilities || {};
  const interior = building.interior || {};
  const construction = building.construction || {};
  const parking = building.parking || {};
  const bldgSummary = building.summary || {};

  const extended = {
      utilities: {
          heatingFuel: utilities.heatingFuel || utilities.heatingfuel || 'Unknown',
          heatingType: utilities.heatingType || utilities.heatingtype || 'Unknown',
      },
      structure: {
          effectiveYearBuilt: bldgSummary.yearBuiltEffective || bldgSummary.yearbuilteffective,
          levels: bldgSummary.levels, unitsCount: bldgSummary.unitsCount, quality: bldgSummary.quality,
          condition: construction.condition, archStyle: bldgSummary.archStyle, wallType: construction.wallType, view: bldgSummary.view
      },
      rooms: {
          roomsTotal: rooms.roomsTotal, 
          beds: rooms.beds, 
          bathsTotal: rooms.bathsTotal,
          bathsFull: rooms.bathsFull, 
          bathFixtures: rooms.bathFixtures
      },
      interior: { basementSize: interior.bsmtSize, fireplaceCount: interior.fplcCount, fireplaceInd: interior.fplcInd },
      parking: { type: parking.garageType || parking.prkgType, size: parking.prkgSize },
      size: { gross: size.grossSize, groundFloor: size.groundFloorSize, living: size.livingSize },
      lot: { lotSizeSqFt: lot.lotSize1 || summary.lotSize1 || 0, lotSizeAcres: lot.lotSize2 || summary.lotSize2 || 0 }
  };

  const transactionHistory = processTransactions(transactionEventsJson, mortgageJson, saleJson);

  const rawTax = taxJson?.property?.[0]?.assessment?.history || [];
  const taxHistory: TaxRecord[] = Array.isArray(rawTax) ? rawTax.map((t: any) => ({
    year: t.taxYear || 0, assessedLandValue: t.market?.mktLandValue || 0, assessedImprovementValue: t.market?.mktImprValue || 0,
    totalAssessedValue: t.market?.mktTtlValue || 0, taxableValue: t.tax?.taxAmt || 0, taxAmount: t.tax?.taxAmt || 0,
    status: 'Paid', documents: []
  })) : [];

  const specificAvmVal = avmJson?.property?.[0]?.avm;
  const embeddedAvmVal = p.avm; 
  const avmDataExtracted = extractAvm(specificAvmVal) || extractAvm(embeddedAvmVal);
  let avmAmount = avmDataExtracted?.value ?? assessment.market?.mktTtlValue ?? assessment.assessed?.assdTtlValue ?? 0;

  const avmData = {
    amount: avmAmount, estimatedRangeLow: avmDataExtracted?.low || (avmAmount * 0.9),
    estimatedRangeHigh: avmDataExtracted?.high || (avmAmount * 1.1), confidenceScore: avmDataExtracted?.scr || 0,
    lastUpdated: avmDataExtracted?.date || new Date().toISOString().split('T')[0] 
  };

  const avmHistory: AVMHistoryRecord[] = []; // Deprecated / unused

  // --- Calculate Open Mortgages from Profile Data ---
  const mortgageProfile = assessment.mortgage || {};
  let mortgageCount = 0;
  let mortgageTotalAmount = 0;
  const mortgageDetails: DetailedMortgage[] = [];

  // Parse First Concurrent
  if (mortgageProfile.FirstConcurrent && mortgageProfile.FirstConcurrent.amount > 0) {
      mortgageCount++;
      mortgageTotalAmount += mortgageProfile.FirstConcurrent.amount;
      
      mortgageDetails.push({
          position: 1,
          amount: mortgageProfile.FirstConcurrent.amount,
          lender: mortgageProfile.FirstConcurrent.lenderLastName || 'Unknown Lender',
          recordingDate: mortgageProfile.FirstConcurrent.date || 'N/A',
          loanType: mortgageProfile.FirstConcurrent.loanTypeCode || 'Unknown',
          termMonths: parseInt(mortgageProfile.FirstConcurrent.term || '0', 10),
          dueDate: mortgageProfile.FirstConcurrent.dueDate,
          documentNumber: mortgageProfile.FirstConcurrent.trustDeedDocumentNumber || mortgageProfile.FirstConcurrent.ident,
          interestRateType: mortgageProfile.FirstConcurrent.interestRateType || 'Unknown' 
      });
  }
  
  // Parse Second Concurrent
  if (mortgageProfile.SecondConcurrent && mortgageProfile.SecondConcurrent.amount > 0) {
      mortgageCount++;
      mortgageTotalAmount += mortgageProfile.SecondConcurrent.amount;
      
      mortgageDetails.push({
          position: 2,
          amount: mortgageProfile.SecondConcurrent.amount,
          lender: mortgageProfile.SecondConcurrent.lenderLastName || 'Unknown Lender',
          recordingDate: mortgageProfile.SecondConcurrent.date || 'N/A',
          loanType: mortgageProfile.SecondConcurrent.loanTypeCode || 'Unknown',
          termMonths: parseInt(mortgageProfile.SecondConcurrent.term || '0', 10),
          dueDate: mortgageProfile.SecondConcurrent.dueDate,
          documentNumber: mortgageProfile.SecondConcurrent.trustDeedDocumentNumber || mortgageProfile.SecondConcurrent.ident,
          interestRateType: mortgageProfile.SecondConcurrent.interestRateType || 'Unknown'
      });
  }
  
  // Fallback to transaction history logic only if needed, but profile data is preferred for the summary.
  const openLiensFromTx = transactionHistory.filter(m => m.eventCategory === 'Mortgage' && m.status === 'Open');
  const lastRefi = transactionHistory.find(m => m.eventCategory === 'Mortgage');
  
  // If we have no profile mortgages but have transaction history, use that for count
  const effectiveMortgageCount = mortgageCount > 0 ? mortgageCount : openLiensFromTx.length;
  const effectiveMortgageAmount = mortgageTotalAmount > 0 ? mortgageTotalAmount : openLiensFromTx.reduce((sum, lien) => sum + (lien.originalAmount || 0), 0);

  const lienSummary = {
    totalCount: effectiveMortgageCount, 
    totalAmount: effectiveMortgageAmount,
    lastRefiDate: mortgageProfile.FirstConcurrent?.date || lastRefi?.recordingDate || null
  };

  const primaryLoan = openLiensFromTx.find(m => m.lienPosition === 1) || openLiensFromTx[0];
  const ltv = avmJson?.property?.[0]?.avm?.loanToValue || p.avm?.loanToValue;
  const activeMortgage = {
    currentValue: (ltv && avmAmount) ? avmAmount * ltv : undefined,
    originalAmount: primaryLoan?.originalAmount || 0,
    originationDate: primaryLoan?.recordingDate || 'N/A',
    lender: primaryLoan?.lenderOrBuyerName || 'N/A'
  };

  const ownerSource = p.owner || assessment.owner || {};
  const ownerName = ownerSource.owner1?.fullName || 'Unknown Owner';
  const ownerMailing = ownerSource.mailingAddressOneLine || '';

  // --- Extract Last Sale ---
  const saleInfo = p.sale || {};
  let lastSaleAmount = 0;
  if (saleInfo.amount && typeof saleInfo.amount === 'object') {
      lastSaleAmount = saleInfo.amount.saleAmt || 0;
  } else if (typeof saleInfo.amount === 'number') {
      lastSaleAmount = saleInfo.amount;
  } else if (saleInfo.saleAmountData && saleInfo.saleAmountData.saleAmt) {
      lastSaleAmount = saleInfo.saleAmountData.saleAmt;
  }

  const lastSaleDate = saleInfo.saleTransDate || saleInfo.saleRecDate || (saleInfo.amount ? saleInfo.amount.saleRecDate : null);
  
  // Check the nested amount object for saleTransType
  const lastSaleType = 
    (saleInfo.amount && saleInfo.amount.saleTransType) || 
    saleInfo.saleTransType || 
    saleInfo.saleType || 
    'Unknown';

  const lastSale = lastSaleAmount > 0 ? {
      amount: lastSaleAmount,
      date: lastSaleDate || 'N/A',
      type: lastSaleType,
      sellerName: saleInfo.sellerName || 'Unknown'
  } : null;


  // --- Extract Tax and Delinquency Information ---
  const taxSrc = assessment.tax || {};
  const assessedSrc = assessment.assessed || {};
  const delinquentSrc = assessment.delinquent || null;

  const recentTaxAmount = taxSrc.taxAmt || 0;
  const recentTaxYear = taxSrc.taxYear ? parseInt(taxSrc.taxYear) : (new Date().getFullYear() - 1);
  const assessedLandValue = assessedSrc.assdLandValue || 0;
  const totalAssessedValue = assessedSrc.assdTtlValue || 0;
  
  // Landshare Calculation
  const landShare = totalAssessedValue > 0 ? (assessedLandValue / totalAssessedValue) : 0;

  // Delinquency Logic
  let relevantDelinquentYear = undefined;
  if (delinquentSrc && delinquentSrc.taxYear) {
      const dYear = parseInt(delinquentSrc.taxYear);
      const saleDate = lastSale ? new Date(lastSale.date) : null;
      
      // "If the delinquency date is older than the most recent sale date, then it should be excluded"
      if (saleDate && !isNaN(saleDate.getTime())) {
          const saleYear = saleDate.getFullYear();
          // Assuming delinquency year refers to the tax year, which is usually calendar year.
          // If Delinquent Year >= Sale Year, it's relevant (occurred during or after ownership start year approx)
          // Actually, precise logic: If dYear < saleYear, assume cleared at sale.
          if (dYear >= saleYear) {
              relevantDelinquentYear = dYear;
          }
      } else {
          // No sale date available, assume delinquency is relevant
          relevantDelinquentYear = dYear;
      }
  }

  const taxInfo = {
      recentTaxAmount,
      recentTaxYear,
      delinquentYear: relevantDelinquentYear,
      landShare,
      assessedLandValue,
      totalAssessedValue
  };

  return {
    id, 
    apn: p.identifier?.apn || 'N/A', 
    address: { 
      street: address.line1 || 'Unknown Address', 
      city: address.locality || '', 
      county: address.countrySecondarySubd || '',
      state: address.countrySubd || '', 
      zip: address.postal1 || '' 
    },
    owner: { name: ownerName, mailingAddress: ownerMailing },
    details: {
      yearBuilt: summary.yearBuilt || bldgSummary.yearBuilt || 0,
      bedrooms: summary.beds || rooms.beds || 0,
      bathrooms: summary.bathsTotal || rooms.bathsTotal || 0,
      sqFt: summary.areaUniversal || size.livingSize || 0,
      propertyType: summary.propertyType || 'Residential'
    },
    avm: avmData, 
    avmHistory, 
    lienSummary, 
    transactionHistory, 
    mortgageDetails,
    taxHistory, 
    extended, 
    activeMortgage,
    lastSale,
    taxInfo, // Include Tax Info
    meta: {
        isMock: false,
        transactionDataAvailable
    }
  };
};

const generateMockProperty = (id: number): Property => {
    // Mock data needs to match the structure for consistent UI testing
    const base = {
        id: id,
        apn: '999-999-999',
        address: { street: '1234 Mockingbird Lane', city: 'Mock City', county: 'Mock County', state: 'CA', zip: '90000' },
        owner: { name: 'John Doe', mailingAddress: '1234 Mockingbird Lane, Mock City, CA 90000' },
        details: { yearBuilt: 2010, bedrooms: 4, bathrooms: 3, sqFt: 2500, propertyType: 'Single Family' },
        avm: { amount: 1250000, estimatedRangeLow: 1150000, estimatedRangeHigh: 1350000, confidenceScore: 95, lastUpdated: new Date().toISOString().split('T')[0] },
        avmHistory: [
           { eventDate: '2023-01-01', amount: { value: 1100000, high: 1150000, low: 1050000, scr: 90, fsd: 5 } },
           { eventDate: '2024-01-01', amount: { value: 1250000, high: 1300000, low: 1200000, scr: 95, fsd: 5 } }
        ],
        lienSummary: { totalCount: 2, totalAmount: 650000, lastRefiDate: '2021-06-15' },
        transactionHistory: [
          { id: 'mock-txn-1', recordingDate: '2021-06-15', documentType: 'Deed of Trust', lienPosition: 1, originalAmount: 500000, loanType: 'Conventional', lenderOrBuyerName: 'Mock Lender LLC', status: 'Open', eventCategory: 'Mortgage', term: '30 Years', interestRateMode: 'Fixed' },
          { id: 'mock-txn-2', recordingDate: '2022-03-10', documentType: 'Deed of Trust', lienPosition: 2, originalAmount: 150000, loanType: 'HELOC', lenderOrBuyerName: 'Second City Bank', status: 'Open', eventCategory: 'Mortgage', term: '15 Years', interestRateMode: 'Variable' },
           { id: 'mock-txn-3', recordingDate: '2015-03-10', documentType: 'Grant Deed', originalAmount: 800000, lenderOrBuyerName: 'John Doe', sellerName: 'Jane Smith', status: 'Sold', eventCategory: 'Sale' }
        ],
        mortgageDetails: [
            { position: 1, amount: 500000, lender: 'Mock Lender LLC', recordingDate: '2021-06-15', loanType: 'Conventional', termMonths: 360, dueDate: '2051-07-01', documentNumber: '123456', interestRateType: 'FIXED RATE' },
            { position: 2, amount: 150000, lender: 'Second City Bank', recordingDate: '2022-03-10', loanType: 'HELOC', termMonths: 180, dueDate: '2037-04-01', documentNumber: '789012', interestRateType: 'VARIABLE' }
        ],
        taxHistory: [{ year: 2023, assessedLandValue: 400000, assessedImprovementValue: 600000, totalAssessedValue: 1000000, taxableValue: 1000000, taxAmount: 12500, status: 'Paid', documents: [] }],
        extended: {
          utilities: { heatingFuel: 'Gas', heatingType: 'Forced Air' },
          structure: { effectiveYearBuilt: 2010, levels: 2, unitsCount: 1, quality: 'Good', condition: 'Good', archStyle: 'Modern', wallType: 'Stucco', view: 'City' },
          rooms: { roomsTotal: 8, bathFixtures: 10, bathsFull: 3, bathsTotal: 3, beds: 4 },
          interior: { basementSize: 0, fireplaceCount: 1, fireplaceInd: 'Y' },
          parking: { type: 'Garage', size: 440 },
          size: { gross: 2500, groundFloor: 1250, living: 2500 },
          lot: { lotSizeSqFt: 5000, lotSizeAcres: 0.11 }
        },
        activeMortgage: { currentValue: 500000, originalAmount: 500000, originationDate: '2021-06-15', lender: 'Mock Lender LLC' },
        lastSale: { amount: 800000, date: '2015-03-10', type: 'Resale', sellerName: 'Jane Smith' },
        taxInfo: { recentTaxAmount: 12500, recentTaxYear: 2023, landShare: 0.4, assessedLandValue: 400000, totalAssessedValue: 1000000, delinquentYear: undefined },
        meta: { isMock: true, transactionDataAvailable: true }
    };
    return base as Property;
};

export const searchProperties = async (criteria: SearchCriteria): Promise<Property[]> => {
    // Shared parameters setup
    const baseParams: Record<string, string> = { 'page': '1', 'pagesize': '10' };
    let searchStrategies: Record<string, string>[] = [];

    if (criteria.type === 'address') {
      const { address1, address2 } = parseSmartAddress(criteria.value);
      const params = { ...baseParams, 'address1': address1 };
      if (address2) params['address2'] = address2;
      searchStrategies.push(params);
    } else if (criteria.type === 'apn') {
      // Smart Parse APN Context from single string
      // e.g. "123-456, Orange, CA" or "123456, 90210"
      const parts = criteria.value.split(',').map(p => p.trim());
      const apnInput = parts[0];
      
      const geoParams: Record<string, string> = {};
      
      // Analyze parts 2+ for Zip, State, or County
      for (let i = 1; i < parts.length; i++) {
          const part = parts[i];
          if (/^\d{5}(-\d{4})?$/.test(part)) {
              geoParams['postal1'] = part;
          } else if (US_STATES.has(part.toUpperCase())) {
              geoParams['countrySubd'] = part.toUpperCase();
          } else if (part.length > 2) {
              // Assume county if text and not state code
              geoParams['countrySecondarySubd'] = part.replace(/ county$/i, '');
          }
      }

      // Try raw APN and clean APN (no dashes)
      const apnClean = apnInput.replace(/[^a-zA-Z0-9]/g, '');
      const apnRaw = apnInput;
      
      searchStrategies.push({ ...baseParams, ...geoParams, 'apn': apnClean });
      
      // If stripping characters changed it (e.g. had dashes), search raw too
      if (apnClean !== apnRaw) {
          searchStrategies.push({ ...baseParams, ...geoParams, 'apn': apnRaw });
      }
    } 

    try {
        const promises = searchStrategies.map(params => 
            fetchAttom("property", '/expandedprofile', params)
                .then(data => data?.property || [])
                .catch(() => [])
        );
        const resultsArrays = await Promise.all(promises);
        const allRawProperties = resultsArrays.flat();
        const processedIds = new Set();
        const mappedProperties: Property[] = [];

        for (const p of allRawProperties) {
            const attomId = p.identifier?.attomId;
            if (attomId && !processedIds.has(attomId)) {
                processedIds.add(attomId);
                try {
                   // Search results do not fetch details
                   const mapped = mapAttomResponseToProperty({ property: [p] }, undefined, undefined, undefined, undefined, undefined, undefined, false);
                   mappedProperties.push(mapped);
                } catch (e) {
                    console.error("Error mapping property", attomId, e);
                }
            }
        }
        
        // Basic profile fallback if needed
        if (mappedProperties.length === 0 && searchStrategies.length > 0) {
             const basicPromises = searchStrategies.map(params => 
                fetchAttom("property", '/basicprofile', params).then(d => d?.property || []).catch(() => [])
            );
            const basicResults = await Promise.all(basicPromises);
            for (const p of basicResults.flat()) {
                const attomId = p.identifier?.attomId;
                if (attomId && !processedIds.has(attomId)) {
                    processedIds.add(attomId);
                     try {
                        const mapped = mapAttomResponseToProperty({ property: [p] }, undefined, undefined, undefined, undefined, undefined, undefined, false);
                        mappedProperties.push(mapped);
                     } catch(e) {}
                }
            }
        }
        return mappedProperties;
    } catch (error) {
        // Re-throw if it's our limit error, otherwise handle gracefully
        if (error instanceof Error && error.message.includes("Limit Exceeded")) {
            throw error;
        }
        // Re-throw configuration errors so the UI can see them
        if (error instanceof Error && error.message.includes("Configuration Error")) {
            throw error;
        }
        console.error("Search failed completely", error);
        return [];
    }
};

// --- NEW LAZY LOADING METHODS ---

export const getPropertyProfile = async (id: number): Promise<Property | null> => {
    if (id === 99999) return generateMockProperty(id);
    
    const attomId = id.toString();
    const params = { attomId: attomId };
    
    // Optimized: Only fetch Profile and AVM initially
    // The "Open Mortgages" summary is now derived from the profile data (expandedprofile).
    // Transaction history and full mortgage history are lazy loaded.
    const [detailRes, avmRes] = await Promise.all([
        fetchAttom("property", '/expandedprofile', params)
            .catch(() => fetchAttom("property", '/basicprofile', params)),
        fetchAttom("property", '/attomavm/detail', params)
            .catch(() => null)
    ]);
    
    if (!detailRes) return null; // If base profile is 404/missing, return null

    return mapAttomResponseToProperty(
        detailRes, 
        avmRes, // Pass the specific AVM response
        undefined, // mortgageRes (deferred)
        undefined, // tax (deferred)
        undefined, // avm history (removed)
        undefined, // sales (deferred)
        undefined, // transactionRes (deferred)
        false // transactionDataAvailable (will be true after lazy load)
    );
};

export const getPropertyTransactions = async (id: number): Promise<{ transactionHistory: TransactionEvent[], lienSummary: LienSummary, activeMortgage: ActiveMortgage, meta: { transactionDataAvailable: boolean } }> => {
    if (id === 99999) {
        const mock = generateMockProperty(id);
        return { 
            transactionHistory: mock.transactionHistory, 
            lienSummary: mock.lienSummary, 
            activeMortgage: mock.activeMortgage, 
            meta: { transactionDataAvailable: mock.meta?.transactionDataAvailable ?? false } 
        };
    }

    const params = { attomId: id.toString() };
    
    let transactionEventsData;
    let transactionDataAvailable = false;
    
    try {
        const res = await fetchAttom("transaction", '/allevents/detail', params);
        if (res) {
            transactionEventsData = res;
            transactionDataAvailable = !!(res?.property?.[0]?.transactionevent?.length);
        }
    } catch(e) { /* ignore */ }
    
    // Reuse helper to process just transactions
    const transactionHistory = processTransactions(transactionEventsData, undefined, undefined);

    const openLiens = transactionHistory.filter(m => m.eventCategory === 'Mortgage' && m.status === 'Open');
    const lastRefi = transactionHistory.find(m => m.eventCategory === 'Mortgage');
    const lienSummary = {
        totalCount: openLiens.length, totalAmount: openLiens.reduce((sum, lien) => sum + (lien.originalAmount || 0), 0),
        lastRefiDate: lastRefi ? lastRefi.recordingDate : null
    };
    const primaryLoan = openLiens.find(m => m.lienPosition === 1) || openLiens[0];
    const activeMortgage = {
        currentValue: undefined, 
        originalAmount: primaryLoan?.originalAmount || 0,
        originationDate: primaryLoan?.recordingDate || 'N/A',
        lender: primaryLoan?.lenderOrBuyerName || 'N/A'
    };

    return { transactionHistory, lienSummary, activeMortgage, meta: { transactionDataAvailable } };
};

export const getPropertyTax = async (id: number): Promise<{ taxHistory: TaxRecord[] }> => {
     if (id === 99999) return { taxHistory: generateMockProperty(id).taxHistory };
     const params = { attomId: id.toString() };
     const res = await fetchAttom("property", '/assessment/history', params);
     
     const rawTax = res?.property?.[0]?.assessment?.history || [];
     const taxHistory: TaxRecord[] = Array.isArray(rawTax) ? rawTax.map((t: any) => ({
        year: t.taxYear || 0, assessedLandValue: t.market?.mktLandValue || 0, assessedImprovementValue: t.market?.mktImprValue || 0,
        totalAssessedValue: t.market?.mktTtlValue || 0, taxableValue: t.tax?.taxAmt || 0, taxAmount: t.tax?.taxAmt || 0,
        status: 'Paid', documents: []
     })) : [];
     
     return { taxHistory };
};

export const getPropertyAvmHistory = async (id: number): Promise<{ avmHistory: AVMHistoryRecord[] }> => {
    // Deprecated / Unused based on latest requirements
    return { avmHistory: [] };
};

// Keep deprecated method for backward compatibility if needed, but we won't use it in UI
export const getPropertyDetail = getPropertyProfile;
