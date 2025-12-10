import { Property, SearchCriteria, TransactionEvent, TaxRecord, AVMHistoryRecord } from '../types';

// ---
// !! IMPORTANT !!
// ---
// You MUST replace the placeholder API key below with your own valid ATTOM API key
// to fetch live property data. The current key is for demonstration purposes only
// and will not retrieve full transaction or mortgage details.
// You can get a key from the ATTOM developer portal.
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

// --- Data Mapping ---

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

const mapAttomResponseToProperty = (
  detailJson: any, 
  avmJson?: any, 
  mortgageJson?: any, 
  taxJson?: any,
  avmHistoryJson?: any,
  saleJson?: any,
  transactionEventsJson?: any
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
          roomsTotal: rooms.roomsTotal, beds: rooms.beds, bathsTotal: rooms.bathsTotal,
          bathsFull: rooms.bathsFull, bathFixtures: rooms.bathFixtures,
      },
      interior: { basementSize: interior.bsmtSize, fireplaceCount: interior.fplcCount, fireplaceInd: interior.fplcInd },
      parking: { type: parking.garageType || parking.prkgType, size: parking.prkgSize },
      size: { gross: size.grossSize, groundFloor: size.groundFloorSize, living: size.livingSize }
  };

  // MERGE STRATEGY FOR TRANSACTION HISTORY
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
  
  // 1. Process primary source: /allevents/detail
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
            if (eventCategory === 'Sale') {
                status = 'Sold';
            }
            if (docTypeLower.includes('release') || docTypeLower.includes('reconveyance')) {
                status = 'Released';
            } else if (docTypeLower.includes('foreclosure')) {
                status = 'Foreclosed';
            }
            
            const amount = sale.saleAmt ?? mortgage.loanAmt ?? 0;

            addTransaction({
                id: `txn-${id}-${index}`,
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
  
  // 2. Process fallback source: /property/mortgage
  const rawMortgages = mortgageJson?.property?.[0]?.mortgage?.history || [];
  if (Array.isArray(rawMortgages)) {
      rawMortgages.forEach((m: any, index: number) => {
          addTransaction({
              id: `mtg-${id}-${index}`, recordingDate: m.recordingDate || 'N/A', documentType: m.documentType || 'Mortgage',
              lienPosition: m.lienPosition || 1, originalAmount: m.amount || 0, loanType: m.loanType || 'Conventional',
              lenderOrBuyerName: m.lenderName || 'Unknown Lender', term: m.term || '', interestRate: m.interestRate,
              interestRateMode: m.interestRateMode,
              status: (m.status || 'Open'), documentNumber: m.documentNumber, eventCategory: 'Mortgage'
          });
      });
  }
  
  // 3. Process fallback source: /sales/history
  const rawSales = saleJson?.property?.[0]?.sale?.history || [];
  if (Array.isArray(rawSales)) {
      rawSales.forEach((s: any, index: number) => {
          addTransaction({
              id: `sale-${id}-${index}`, recordingDate: s.saleRecDate || s.saleTransDate || 'N/A', documentType: s.documentType || 'Sale/Transfer',
              originalAmount: s.amount?.saleAmt || s.saleAmount || 0,
              lenderOrBuyerName: s.buyer?.[0]?.fullName || s.buyer?.fullName || 'Unknown Buyer',
              sellerName: s.seller?.[0]?.fullName || s.seller?.fullName || '', status: 'Sold', eventCategory: 'Sale'
          });
      });
  }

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
    avm: avmData, avmHistory, lienSummary, transactionHistory, taxHistory, extended, activeMortgage
  };
};

const generateMockProperty = (id: number): Property => {
    return {
        id: 99999, apn: 'MOCK-DATA-123', address: { street: '123 Mockingbird Lane', city: 'Demo City', county: 'Mock County', state: 'CA', zip: '90210' },
        owner: { name: 'Jane Doe (Mock)', mailingAddress: '123 Mockingbird Lane, Demo City, CA 90210' }, 
        details: { yearBuilt: 2020, bedrooms: 4, bathrooms: 3, sqFt: 2800, propertyType: 'Single Family' },
        avm: { amount: 1250000, estimatedRangeLow: 1100000, estimatedRangeHigh: 1400000, confidenceScore: 92, lastUpdated: '2023-10-26' },
        avmHistory: [
            { eventDate: '2022-01-15', amount: { value: 950000, high: 1000000, low: 900000, scr: 88, fsd: 0 } },
            { eventDate: '2022-07-20', amount: { value: 1100000, high: 1150000, low: 1050000, scr: 90, fsd: 0 } },
            { eventDate: '2023-01-30', amount: { value: 1200000, high: 1280000, low: 1120000, scr: 91, fsd: 0 } },
            { eventDate: '2023-10-26', amount: { value: 1250000, high: 1400000, low: 1100000, scr: 92, fsd: 0 } },
        ],
        lienSummary: { totalCount: 1, totalAmount: 750000, lastRefiDate: '2023-08-15' },
        transactionHistory: [
            { id: 't1', recordingDate: '2023-08-15', documentType: 'Deed of Trust', lienPosition: 1, originalAmount: 750000, loanType: 'Conventional', lenderOrBuyerName: 'Prestige Mortgage Corp.', term: '30 Years', interestRateMode: 'Fixed', status: 'Open', eventCategory: 'Mortgage' },
            { id: 't2', recordingDate: '2023-08-15', documentType: 'Grant Deed', originalAmount: 1150000, lenderOrBuyerName: 'Jane Doe (Mock)', sellerName: 'John Smith', status: 'Sold', eventCategory: 'Sale' },
            { id: 't3', recordingDate: '2021-05-20', documentType: 'Deed of Trust', lienPosition: 1, originalAmount: 600000, loanType: 'Conventional', lenderOrBuyerName: 'First National Bank', term: '30 Years', status: 'Released', eventCategory: 'Mortgage' },
            { id: 't4', recordingDate: '2021-05-20', documentType: 'Full Reconveyance', originalAmount: 0, lenderOrBuyerName: 'First National Bank', status: 'Released', eventCategory: 'Mortgage' },
            { id: 't5', recordingDate: '2021-05-20', documentType: 'Grant Deed', originalAmount: 900000, lenderOrBuyerName: 'John Smith', sellerName: 'Builder Corp.', status: 'Sold', eventCategory: 'Sale' },
            { id: 't6', recordingDate: '2019-02-10', documentType: 'Deed of Trust', originalAmount: 150000, lenderOrBuyerName: 'Equity Lending', term: '15 Years', status: 'Released', eventCategory: 'Mortgage' },
            { id: 't7', recordingDate: '2019-02-10', documentType: 'Deed of Trust', lienPosition: 2, originalAmount: 50000, loanType: 'HELOC', lenderOrBuyerName: 'Local Credit Union', status: 'Released', eventCategory: 'Mortgage' },
            { id: 't8', recordingDate: '2017-11-01', documentType: 'Notice of Default', originalAmount: 0, lenderOrBuyerName: 'Some Lender', status: 'Notice', eventCategory: 'Mortgage' },
            { id: 't9', recordingDate: '2015-06-30', documentType: 'Grant Deed', originalAmount: 450000, lenderOrBuyerName: 'Previous Owner', status: 'Sold', eventCategory: 'Sale' },
        ],
        taxHistory: [
            { year: 2023, assessedLandValue: 300000, assessedImprovementValue: 800000, totalAssessedValue: 1100000, taxableValue: 1100000, taxAmount: 13200, status: 'Paid', documents: [] },
            { year: 2022, assessedLandValue: 280000, assessedImprovementValue: 720000, totalAssessedValue: 1000000, taxableValue: 1000000, taxAmount: 12000, status: 'Paid', documents: [] },
        ],
        extended: { 
            utilities: { heatingFuel: 'Gas', heatingType: 'Forced Air' }, 
            structure: { effectiveYearBuilt: 2021, levels: 2, condition: 'Excellent' },
            rooms: { roomsTotal: 8, beds: 4, bathsTotal: 3 },
            interior: { fireplaceCount: 1 },
            parking: { type: 'Attached Garage', size: 400 },
            size: { gross: 3000, living: 2800 }
        },
        activeMortgage: { originalAmount: 750000, originationDate: '2023-08-15', lender: 'Prestige Mortgage Corp.' }
    };
};

export const searchProperties = async (criteria: SearchCriteria): Promise<Property[]> => {
    const params: Record<string, string> = {};
    if (criteria.type === 'address') {
      const { address1, address2 } = parseSmartAddress(criteria.value);
      params['address1'] = address1;
      if (address2) params['address2'] = address2;
    } else if (criteria.type === 'apn') {
      const parts = criteria.value.split(',');
      params['apn'] = parts[0].replace(/[^a-zA-Z0-9]/g, '');
      if (parts.length > 1) params['postal1'] = parts[1].trim();
    } else if (criteria.type === 'owner') {
      // For owner search, return a mock property to demonstrate UI features
      // as owner search with a live API can be complex and return many results.
      return [generateMockProperty(99999)]; 
    }

    try {
        const data = await fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/expandedprofile', params);
        if (data?.property && Array.isArray(data.property)) {
           return await Promise.all(data.property.map(async (p: any) => {
               const attomId = p.identifier?.attomId;
               let avmJson, transactionEventsJson;
               if (attomId) {
                   const [avmRes, transactionRes] = await Promise.allSettled([
                       fetchAttom(ATTOM_PROPERTY_API_BASE, '/attomavm/detail', { attomId: attomId.toString() }),
                       fetchAttom(ATTOM_TRANSACTION_API_BASE, '/allevents/detail', { attomId: attomId.toString() })
                   ]);
                   avmJson = avmRes.status === 'fulfilled' ? avmRes.value : undefined;
                   transactionEventsJson = transactionRes.status === 'fulfilled' ? transactionRes.value : undefined;
               }
               return mapAttomResponseToProperty({ property: [p] }, avmJson, undefined, undefined, undefined, undefined, transactionEventsJson);
           }));
        }
        return [];
    } catch (error) {
        console.warn("Expanded profile failed, fallback to basic...", error);
        try {
            const basicData = await fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/basicprofile', params);
             if (basicData?.property) {
                return await Promise.all(basicData.property.map(async (p: any) => {
                    const attomId = p.identifier?.attomId;
                    let avmJson, transactionEventsJson;
                    if (attomId) {
                        const [avmRes, transactionRes] = await Promise.allSettled([
                           fetchAttom(ATTOM_PROPERTY_API_BASE, '/attomavm/detail', { attomId: attomId.toString() }),
                           fetchAttom(ATTOM_TRANSACTION_API_BASE, '/allevents/detail', { attomId: attomId.toString() })
                        ]);
                        avmJson = avmRes.status === 'fulfilled' ? avmRes.value : undefined;
                        transactionEventsJson = transactionRes.status === 'fulfilled' ? transactionRes.value : undefined;
                    }
                    return mapAttomResponseToProperty({ property: [p] }, avmJson, undefined, undefined, undefined, undefined, transactionEventsJson);
                }));
             }
        } catch (basicError) {
             console.error("Basic search failed", basicError);
        }
        return [];
    }
};

export const getPropertyDetail = async (id: number): Promise<Property | null> => {
    // If the ID is the mock ID, return the mock property directly.
    if (id === 99999) {
        return generateMockProperty(id);
    }
    
    const attomId = id.toString();
    const params = { attomId: attomId };
    let detailData;
    try {
        detailData = await fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/expandedprofile', params);
    } catch (e) {
        try {
            detailData = await fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/basicprofile', params);
        } catch (finalError) {
            throw new Error("Could not retrieve property details.");
        }
    }

    if (!detailData || !detailData.property) {
       throw new Error("Property detail data is missing.");
    }
    
    // Fetch all data sources in parallel for a comprehensive view
    const [avmRes, taxRes, avmHistoryRes, transactionEventsRes, mortgageRes, saleRes] = await Promise.allSettled([
      fetchAttom(ATTOM_PROPERTY_API_BASE, '/attomavm/detail', params),  
      fetchAttom(ATTOM_PROPERTY_API_BASE, '/assessment/history', params),
      fetchAttom(ATTOM_PROPERTY_API_BASE, '/valuation/avmhistory/detail', params),
      fetchAttom(ATTOM_TRANSACTION_API_BASE, '/allevents/detail', params),
      fetchAttom(ATTOM_PROPERTY_API_BASE, '/property/mortgage', params), 
      fetchAttom(ATTOM_PROPERTY_API_BASE, '/sales/history', params)
    ]);

    const avmData = avmRes.status === 'fulfilled' ? avmRes.value : {};
    const taxData = taxRes.status === 'fulfilled' ? taxRes.value : {};
    const avmHistoryData = avmHistoryRes.status === 'fulfilled' ? avmHistoryRes.value : {};
    const transactionEventsData = transactionEventsRes.status === 'fulfilled' ? transactionEventsRes.value : {};
    const mortgageData = mortgageRes.status === 'fulfilled' ? mortgageRes.value : {};
    const saleData = saleRes.status === 'fulfilled' ? saleRes.value : {};

    // FIX: Corrected variable name from transactionEventsJson to transactionEventsData
    return mapAttomResponseToProperty(detailData, avmData, mortgageData, taxData, avmHistoryData, saleData, transactionEventsData);
};