
import { Property, SearchCriteria, TransactionEvent, TaxRecord, AVMHistoryRecord, LienSummary, ActiveMortgage } from '../types';
import { authService } from './authService';

// ---
// !! IMPORTANT !!
// ---
// You MUST replace the placeholder API key below with your own valid ATTOM API key
// to fetch live property data.
const ATTOM_API_KEY = '0a9b00288d0c227353a398682188a855';
// ---

const ATTOM_PROPERTY_API_BASE = 'https://api.gateway.attomdata.com/propertyapi/v1.0.0';
const ATTOM_TRANSACTION_API_BASE = 'https://api.gateway.attomdata.com/transactionapi/v1.0.0';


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

// --- HTTP Helper ---

export const getAttomApiKey = (): string => {
  return ATTOM_API_KEY;
};

const fetchAttom = async (base: string, endpoint: string, params: Record<string, string>) => {
  // 1. Check Rate Limit before initiating request
  const allowed = authService.checkAndIncrementUsage();
  if (!allowed) {
      // Throw a specific error that the UI can catch
      throw new Error("Monthly Request Limit Exceeded. Please contact your administrator for additional credits.");
  }

  const apiKey = getAttomApiKey();
  if (!apiKey || apiKey === 'YOUR_ATTOM_API_KEY_HERE') {
      throw new Error("ATTOM API Key is not configured. Please set it in attomService.ts");
  }
  const url = new URL(`${base}${endpoint}`);
  Object.keys(params).forEach(key => {
    if (params[key]) url.searchParams.append(key, params[key]);
  });

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'apikey': apiKey,
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      if (response.status === 403 || response.status === 401) {
          console.warn(`[ATTOM API Restricted] ${base}${endpoint} - Key may not support this endpoint.`);
          throw new Error("API Key Restricted");
      }
      let errorMsg = response.statusText;
      try {
          const errJson = await response.json();
          if (errJson.status?.msg) errorMsg = errJson.status.msg;
      } catch (e) { /* ignore */ }
      console.error(`[ATTOM API Error] ${response.status} ${errorMsg} for ${base}${endpoint}`);
      throw new Error(`API Error (${response.status}): ${errorMsg}`);
    }

    const json = await response.json();
    return json;
  } catch (error) {
    console.error(`[ATTOM API Failed] ${base}${endpoint}`, error);
    throw error;
  }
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
    const key = `${event.recordingDate}-${event.documentType}-${event.originalAmount}`;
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

  const rawAvmHistory = avmHistoryJson?.property?.[0]?.avmhistory || [];
  const avmHistory: AVMHistoryRecord[] = Array.isArray(rawAvmHistory) ? rawAvmHistory.map((h: any) => ({
    eventDate: h.eventDate, amount: { value: h.amount?.value || 0, high: h.amount?.high || 0, low: h.amount?.low || 0, scr: h.amount?.scr || 0, fsd: h.amount?.fsd || 0 }
  })) : [];

  const openLiens = transactionHistory.filter(m => m.eventCategory === 'Mortgage' && m.status === 'Open');
  const lastRefi = transactionHistory.find(m => m.eventCategory === 'Mortgage');
  const lienSummary = {
    totalCount: openLiens.length, totalAmount: openLiens.reduce((sum, lien) => sum + (lien.originalAmount || 0), 0),
    lastRefiDate: lastRefi ? lastRefi.recordingDate : null
  };

  const primaryLoan = openLiens.find(m => m.lienPosition === 1) || openLiens[0];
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
    taxHistory, 
    extended, 
    activeMortgage,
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
            fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/expandedprofile', params)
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
                fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/basicprofile', params).then(d => d?.property || []).catch(() => [])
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
        console.error("Search failed completely", error);
        return [];
    }
};

// --- NEW LAZY LOADING METHODS ---

export const getPropertyProfile = async (id: number): Promise<Property | null> => {
    if (id === 99999) return generateMockProperty(id);
    
    const attomId = id.toString();
    const params = { attomId: attomId };
    
    // We execute these in parallel to ensure "Open Liens" count is accurate on load
    // while keeping performance relatively high.
    // 1. Profile Data (Basic Details, AVM)
    // 2. Transaction Data (For accurate Open Liens count)
    // 3. AVM Data (For accurate Valuation)
    const [detailRes, transactionRes, avmRes] = await Promise.all([
        fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/expandedprofile', params)
            .catch(() => fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/basicprofile', params)),
        fetchAttom(ATTOM_TRANSACTION_API_BASE, '/allevents/detail', params)
            .catch(() => null), // If transactions fail/restrict, we still show the profile
        fetchAttom(ATTOM_PROPERTY_API_BASE, '/attomavm/detail', params)
            .catch(() => null)
    ]);
    
    return mapAttomResponseToProperty(
        detailRes, 
        avmRes, // Pass the specific AVM response
        undefined, // mortgage (covered in allevents)
        undefined, // tax (lazy loaded)
        undefined, // avm history (removed)
        undefined, // sales (covered in allevents)
        transactionRes, 
        !!(transactionRes?.property?.[0]?.transactionevent?.length)
    );
};

export const getPropertyTransactions = async (id: number): Promise<{ transactionHistory: TransactionEvent[], lienSummary: LienSummary, activeMortgage: ActiveMortgage, meta: { transactionDataAvailable: boolean } }> => {
    // This function can still be used if we need to re-fetch or if we changed logic,
    // but primarily the data is now loaded via getPropertyProfile.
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
        const res = await fetchAttom(ATTOM_TRANSACTION_API_BASE, '/allevents/detail', params);
        transactionEventsData = res;
        transactionDataAvailable = !!(res?.property?.[0]?.transactionevent?.length);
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
     const res = await fetchAttom(ATTOM_PROPERTY_API_BASE, '/assessment/history', params);
     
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