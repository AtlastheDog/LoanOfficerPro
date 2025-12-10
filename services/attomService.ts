import { Property, SearchCriteria, TransactionEvent, TaxRecord, AVMHistoryRecord } from '../types';

const ATTOM_API_BASE = 'https://api.gateway.attomdata.com/propertyapi/v1.0.0';
const ATTOM_API_KEY = '0a9b00288d0c227353a398682188a855';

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

const fetchAttom = async (endpoint: string, params: Record<string, string>) => {
  const apiKey = getAttomApiKey();
  const url = new URL(`${ATTOM_API_BASE}${endpoint}`);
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
      // Try to parse error
      let errorMsg = response.statusText;
      try {
          const errJson = await response.json();
          if (errJson.status?.msg) errorMsg = errJson.status.msg;
      } catch (e) { /* ignore */ }
      console.error(`[ATTOM API Error] ${response.status} ${errorMsg} for ${endpoint}`);
      throw new Error(`API Error (${response.status}): ${errorMsg}`);
    }

    const json = await response.json();
    return json;
  } catch (error) {
    console.error(`[ATTOM API Failed] ${endpoint}`, error);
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
    
    // Check for nested V2 structure: avm.amount.value (and scr)
    if (sourceObj.amount && typeof sourceObj.amount === 'object') {
      const val = sourceObj.amount.value ?? sourceObj.amount.Value;
      
      if (val !== undefined && val !== null) {
        return {
          value: Number(val),
          // Ensure we catch 'scr', 'Scr', 'SRC', 'src' to be safe based on user comments/docs variation
          scr: Number(sourceObj.amount.scr ?? sourceObj.amount.Scr ?? sourceObj.amount.src ?? sourceObj.amount.SRC ?? 0),
          low: Number(sourceObj.amount.low ?? sourceObj.amount.Low ?? 0),
          high: Number(sourceObj.amount.high ?? sourceObj.amount.High ?? 0),
          date: sourceObj.eventDate
        };
      }
    }
    
    // Check if amount is direct value (legacy)
    if (sourceObj.amount && typeof sourceObj.amount === 'number') {
      return { value: sourceObj.amount, scr: 0, low: 0, high: 0, date: sourceObj.eventDate };
    }

    // Direct properties on the object (some API versions flattened this)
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
  saleJson?: any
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
  const improvement = assessment.improvement || {};
  
  // Extended Details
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
          levels: bldgSummary.levels,
          unitsCount: bldgSummary.unitsCount || bldgSummary.unitscount,
          quality: bldgSummary.quality,
          condition: construction.condition,
          archStyle: bldgSummary.archStyle || bldgSummary.archstyle,
          wallType: construction.wallType || construction.walltype,
          view: bldgSummary.view
      },
      rooms: {
          roomsTotal: rooms.roomsTotal || rooms.roomstotal,
          beds: rooms.beds,
          bathsTotal: rooms.bathsTotal || rooms.bathstotal,
          bathsFull: rooms.bathsFull || rooms.bathsfull,
          bathFixtures: rooms.bathFixtures || rooms.bathfixtures,
      },
      interior: {
          basementSize: interior.bsmtSize || interior.bsmtsize,
          fireplaceCount: interior.fplcCount || interior.fplccount,
          fireplaceInd: interior.fplcInd || interior.fplcind
      },
      parking: {
          type: parking.garageType || parking.garagetype || parking.prkgType || parking.prkgtype,
          size: parking.prkgSize || parking.prkgsize
      },
      size: {
          gross: size.grossSize || size.grosssize,
          groundFloor: size.groundFloorSize || size.groundfloorsize,
          living: size.livingSize || size.livingsize
      }
  };

  // 1. Transaction History (Merge Mortgage and Sales)
  const transactionHistory: TransactionEvent[] = [];

  // 1a. Parse Mortgage History
  const rawMortgages = 
    mortgageJson?.property?.[0]?.assessment?.mortgage?.history || 
    mortgageJson?.property?.[0]?.mortgage?.history ||
    mortgageJson?.property?.[0]?.sale?.mortgage?.history ||
    p.assessment?.mortgage?.history ||
    p.mortgage?.history ||
    p.sale?.mortgage?.history ||
    []; 
    
  if (Array.isArray(rawMortgages)) {
    rawMortgages.forEach((m: any, index: number) => {
        transactionHistory.push({
            id: `mtg-${id}-${index}`,
            recordingDate: m.recordingDate || 'N/A',
            documentType: m.documentType || 'Mortgage',
            lienPosition: m.lienPosition || 1, 
            originalAmount: m.amount || 0,
            loanType: m.loanType || 'Conventional',
            lenderOrBuyerName: m.lenderName || 'Unknown Lender',
            term: m.term || '',
            interestRate: m.interestRate,
            status: (m.status || 'Open'), 
            documentNumber: m.documentNumber,
            eventCategory: 'Mortgage'
        });
    });
  }

  // 1b. Parse Sales History
  const rawSales = 
    saleJson?.property?.[0]?.sale?.history ||
    p.sale?.history ||
    [];

  if (Array.isArray(rawSales)) {
    rawSales.forEach((s: any, index: number) => {
        const buyerName = s.buyer?.[0]?.fullName || s.buyer?.fullName || '';
        const sellerName = s.seller?.[0]?.fullName || s.seller?.fullName || '';
        transactionHistory.push({
            id: `sale-${id}-${index}`,
            recordingDate: s.saleRecDate || s.saleTransDate || 'N/A',
            documentType: s.documentType || 'Sale/Transfer',
            originalAmount: s.amount?.saleAmt || s.saleAmount || 0,
            lenderOrBuyerName: buyerName || 'Unknown Buyer',
            sellerName: sellerName,
            status: 'Sold',
            eventCategory: 'Sale'
        });
    });
  }

  // 2. Tax History
  const rawTax = 
    taxJson?.property?.[0]?.assessment?.history || 
    taxJson?.property?.[0]?.tax?.history || 
    p.assessment?.history || 
    [];

  const taxHistory: TaxRecord[] = Array.isArray(rawTax)
    ? rawTax.map((t: any) => ({
        year: t.taxYear || 0,
        assessedLandValue: t.market?.mktLandValue || 0,
        assessedImprovementValue: t.market?.mktImprValue || 0,
        totalAssessedValue: t.market?.mktTtlValue || 0,
        taxableValue: t.tax?.taxAmt || 0, 
        taxAmount: t.tax?.taxAmt || 0,
        status: 'Paid',
        documents: []
      }))
    : [];

  // 3. AVM Data
  const specificAvmVal = avmJson?.property?.[0]?.avm;
  const embeddedAvmVal = p.avm;
  const avmDataExtracted = extractAvm(specificAvmVal) || extractAvm(embeddedAvmVal);
  
  let avmAmount = avmDataExtracted?.value;
  if (avmAmount === undefined || avmAmount === null) {
     avmAmount = assessment.market?.mktttlvalue || assessment.market?.mktTtlValue;
  }
  if (avmAmount === undefined || avmAmount === null) {
     avmAmount = assessment.assessed?.assdttlvalue || assessment.assessed?.assdTtlValue || 0;
  }

  const avmData = {
    amount: avmAmount,
    estimatedRangeLow: avmDataExtracted?.low || (avmAmount * 0.9),
    estimatedRangeHigh: avmDataExtracted?.high || (avmAmount * 1.1),
    confidenceScore: avmDataExtracted?.scr || 0,
    lastUpdated: avmDataExtracted?.date || new Date().toISOString().split('T')[0] 
  };

  // 4. AVM History List
  const rawAvmHistory = avmHistoryJson?.property?.[0]?.avmhistory || [];
  const avmHistory: AVMHistoryRecord[] = Array.isArray(rawAvmHistory)
      ? rawAvmHistory.map((h: any) => ({
          eventDate: h.eventDate,
          amount: {
              value: h.amount?.value || 0,
              high: h.amount?.high || 0,
              low: h.amount?.low || 0,
              scr: h.amount?.scr || 0,
              fsd: h.amount?.fsd || 0
          }
      }))
      : [];

  // 5. Lien Summary (Filter for Open Mortgages Only)
  const openLiens = transactionHistory.filter(m => m.eventCategory === 'Mortgage' && (m.status === 'Open' || m.status === 'NOD'));
  // Find the latest mortgage recording date from the transaction history
  const lastRefi = transactionHistory.find(m => m.eventCategory === 'Mortgage');

  const lienSummary = {
    totalCount: openLiens.length,
    totalAmount: openLiens.reduce((sum, lien) => sum + (lien.originalAmount || 0), 0),
    lastRefiDate: lastRefi ? lastRefi.recordingDate : null
  };

  // 6. Active Mortgage
  const primaryLoan = transactionHistory.find(m => m.eventCategory === 'Mortgage' && m.status === 'Open' && m.lienPosition === 1) || 
                      transactionHistory.find(m => m.eventCategory === 'Mortgage' && m.status === 'Open'); 

  const ltv = avmJson?.property?.[0]?.avm?.loanToValue || p.avm?.loanToValue;
  let estimatedCurrentValue = undefined;
  if (ltv && avmAmount) {
      estimatedCurrentValue = avmAmount * ltv;
  }

  const activeMortgage = {
      currentValue: estimatedCurrentValue,
      originalAmount: primaryLoan?.originalAmount || 0,
      originationDate: primaryLoan?.recordingDate || 'N/A',
      lender: primaryLoan?.lenderOrBuyerName || 'N/A'
  };

  const ownerSource = p.owner || assessment.owner || {};
  const ownerName = 
      ownerSource.owner1?.fullName || 
      ownerSource.owner1?.fullname || 
      ownerSource.owner1?.lastName || 
      'Unknown Owner';
      
  const ownerMailing = ownerSource.mailingAddressOneLine || ownerSource.mailingAddress?.line1 || '';

  return {
    id: id,
    apn: p.identifier?.apn || 'N/A',
    address: {
      street: address.line1 || 'Unknown Address',
      city: address.locality || '',
      state: address.countrySubd || '',
      zip: address.postal1 || ''
    },
    owner: {
      name: ownerName,
      mailingAddress: ownerMailing
    },
    details: {
      yearBuilt: summary.yearBuilt || building.summary?.yearBuilt || improvement.yearBuilt || 0,
      bedrooms: summary.beds || rooms.beds || improvement.beds || 0,
      bathrooms: summary.bathsTotal || rooms.bathsTotal || improvement.bathsTotal || 0,
      sqFt: summary.areaUniversal || size.universalSize || size.livingSize || improvement.bldgArea || 0,
      propertyType: summary.propertyType || summary.propType || summary.propClass || 'Residential'
    },
    avm: avmData,
    avmHistory,
    lienSummary,
    transactionHistory,
    taxHistory,
    extended,
    activeMortgage
  };
};

const generateMockProperty = (id: number): Property => {
    return {
        id: 99999,
        apn: 'MOCK-DATA',
        address: { street: 'Owner Search Demo St', city: 'Demo City', state: 'CA', zip: '00000' },
        owner: { name: 'Owner Name Search Result', mailingAddress: '' },
        details: { yearBuilt: 2020, bedrooms: 3, bathrooms: 2, sqFt: 1500, propertyType: 'Residential' },
        avm: { amount: 500000, estimatedRangeLow: 450000, estimatedRangeHigh: 550000, confidenceScore: 80, lastUpdated: '2023-01-01' },
        avmHistory: [],
        lienSummary: { totalCount: 0, totalAmount: 0, lastRefiDate: null },
        transactionHistory: [],
        taxHistory: [],
        extended: {
            utilities: { heatingFuel: 'N/A', heatingType: 'N/A' },
            structure: {},
            rooms: { beds: 3, bathsTotal: 2 },
            interior: {},
            parking: {},
            size: {}
        },
        activeMortgage: {
            originalAmount: 400000,
            originationDate: '2020-01-01',
            lender: 'Mock Lender'
        }
    };
};

export const searchProperties = async (criteria: SearchCriteria): Promise<Property[]> => {
    let endpoint = '/property/expandedprofile'; 
    const params: Record<string, string> = {};

    if (criteria.type === 'address') {
      const { address1, address2 } = parseSmartAddress(criteria.value);
      params['address1'] = address1;
      if (address2) params['address2'] = address2;
    } else if (criteria.type === 'apn') {
      const parts = criteria.value.split(',');
      if (parts.length > 1) {
          const apn = parts[0].replace(/[^a-zA-Z0-9]/g, '');
          const zip = parts[1].trim();
          params['apn'] = apn;
          params['postal1'] = zip;
      } else {
          params['apn'] = criteria.value.replace(/[^a-zA-Z0-9]/g, '');
      }
    } else if (criteria.type === 'owner') {
      return [generateMockProperty(2)]; 
    }

    try {
        const data = await fetchAttom(endpoint, params);
        if (data?.property && Array.isArray(data.property)) {
           // Enrich search results with specific AVM data to match detail view
           return await Promise.all(data.property.map(async (p: any) => {
               const attomId = p.identifier?.attomId;
               let avmJson = undefined;
               if (attomId) {
                   try {
                       avmJson = await fetchAttom('/attomavm/detail', { attomId: attomId.toString() });
                   } catch (e) { /* ignore fallback */ }
               }
               // Note: We don't fetch full sales history for search results for performance
               return mapAttomResponseToProperty({ property: [p] }, avmJson);
           }));
        }
        return [];
    } catch (error) {
        console.warn("Expanded profile failed, fallback to basic...", error);
        try {
            const basicData = await fetchAttom('/property/basicprofile', params);
             if (basicData?.property) {
                return await Promise.all(basicData.property.map(async (p: any) => {
                    const attomId = p.identifier?.attomId;
                    let avmJson = undefined;
                    if (attomId) {
                        try {
                            avmJson = await fetchAttom('/attomavm/detail', { attomId: attomId.toString() });
                        } catch (e) { /* ignore fallback */ }
                    }
                    return mapAttomResponseToProperty({ property: [p] }, avmJson);
                }));
             }
        } catch (basicError) {
             console.error("Basic search failed", basicError);
        }
        return [];
    }
};

export const getPropertyDetail = async (id: number): Promise<Property | null> => {
    const attomId = id.toString();
    const params = { attomId: attomId };
    
    // Fetch all details in parallel, allowing some to fail
    const [detailRes, avmRes, mortgageRes, taxRes, avmHistoryRes, saleRes] = await Promise.allSettled([
      fetchAttom('/property/expandedprofile', params),
      fetchAttom('/attomavm/detail', params),  
      fetchAttom('/property/mortgage', params), 
      fetchAttom('/assessment/history', params),
      fetchAttom('/valuation/avmhistory/detail', params),
      fetchAttom('/sales/history', params)
    ]);

    let detailData = detailRes.status === 'fulfilled' ? detailRes.value : null;

    if (!detailData || !detailData.property) {
        try {
             detailData = await fetchAttom('/property/basicprofile', params);
        } catch (fallbackError) {
             try {
                detailData = await fetchAttom('/property/detail', params);
             } catch (finalError) {
                throw new Error("Could not retrieve property details.");
             }
        }
    }

    if (!detailData || !detailData.property) {
       throw new Error("Property detail data is missing.");
    }

    const avmData = avmRes.status === 'fulfilled' ? avmRes.value : {};
    const mortgageData = mortgageRes.status === 'fulfilled' ? mortgageRes.value : {};
    const taxData = taxRes.status === 'fulfilled' ? taxRes.value : {};
    const avmHistoryData = avmHistoryRes.status === 'fulfilled' ? avmHistoryRes.value : {};
    const saleData = saleRes.status === 'fulfilled' ? saleRes.value : {};

    return mapAttomResponseToProperty(detailData, avmData, mortgageData, taxData, avmHistoryData, saleData);
};
