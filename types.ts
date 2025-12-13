
export interface PropertyAddress {
  street: string;
  city: string;
  county?: string;
  state: string;
  zip: string;
}

export interface PropertyDetails {
  yearBuilt: number;
  bedrooms: number;
  bathrooms: number;
  sqFt: number;
  lotSqFt?: number;
  propertyType: string;
}

export interface PropertyOwner {
  name: string;
  mailingAddress?: string;
}

export interface AVMData {
  amount: number;
  estimatedRangeLow: number;
  estimatedRangeHigh: number;
  confidenceScore: number;
  lastUpdated: string;
}

export interface AVMHistoryRecord {
  eventDate: string;
  amount: {
    value: number;
    high: number;
    low: number;
    scr: number; // confidence score
    fsd: number; // forecast standard deviation
  };
}

export interface LienSummary {
  totalCount: number;
  totalAmount: number;
  lastRefiDate: string | null;
}

export interface TransactionEvent {
  id: string;
  recordingDate: string;
  documentType: string;
  lienPosition?: number;
  originalAmount: number;
  loanType?: string; // e.g., 'Conventional', 'FHA', 'VA'
  lenderOrBuyerName: string; // Combined field for Lender or Buyer
  sellerName?: string; // Specific for sales
  term?: string; // e.g., '30 Years'
  interestRate?: number;
  interestRateMode?: string; // e.g., 'Fixed', 'Adjustable'
  status: string; // 'Open', 'Released', 'Foreclosed', 'Sold', etc.
  documentNumber?: string;
  eventCategory: 'Mortgage' | 'Sale';
}

export interface TaxRecord {
  year: number;
  assessedLandValue: number;
  assessedImprovementValue: number;
  totalAssessedValue: number;
  taxableValue: number;
  taxAmount: number;
  status: 'Paid' | 'Delinquent';
  documents: string[]; // URLs or IDs
}

export interface ExtendedPropertyDetails {
  utilities: {
    heatingFuel: string;
    heatingType: string;
  };
  structure: {
    effectiveYearBuilt?: number;
    levels?: number; // stories
    unitsCount?: number;
    quality?: string;
    condition?: string;
    archStyle?: string;
    wallType?: string;
    view?: string;
  };
  rooms: {
    roomsTotal?: number;
    bathFixtures?: number;
    bathsFull?: number;
    bathsTotal?: number;
  };
  interior: {
    basementSize?: number;
    fireplaceCount?: number;
    fireplaceInd?: string;
  };
  parking: {
    type?: string;
    size?: number;
  };
  size: {
    gross?: number;
    groundFloor?: number;
    living?: number;
  };
  lot: {
    lotSizeSqFt?: number;
    lotSizeAcres?: number;
  };
}

export interface ActiveMortgage {
  currentValue?: number;
  originalAmount: number;
  originationDate: string;
  lender: string;
}

// New Interface for Detailed Mortgage Data from Profile
export interface DetailedMortgage {
  position: number;
  amount: number;
  lender: string;
  recordingDate: string;
  loanType: string;
  termMonths: number;
  dueDate: string;
  documentNumber: string;
  interestRateType?: string; 
}

export interface LastSaleData {
  date: string;
  amount: number;
  type: string;
  documentType?: string;
  sellerName?: string;
}

export interface TaxInfo {
  recentTaxAmount: number;
  recentTaxYear: number;
  delinquentYear?: number;
  landShare: number; // percentage as decimal (0.0 - 1.0)
  assessedLandValue: number;
  totalAssessedValue: number;
}

// The main Property object aggregated from different endpoints
export interface Property {
  id: number;
  apn: string;
  address: PropertyAddress;
  owner: PropertyOwner;
  details: PropertyDetails;
  avm: AVMData;
  avmHistory: AVMHistoryRecord[];
  lienSummary: LienSummary;
  transactionHistory: TransactionEvent[];
  mortgageDetails: DetailedMortgage[];
  taxHistory: TaxRecord[];
  extended: ExtendedPropertyDetails;
  activeMortgage: ActiveMortgage;
  lastSale: LastSaleData | null;
  taxInfo: TaxInfo; // Added this field
  meta?: {
    isMock?: boolean;
    transactionDataAvailable?: boolean;
  };
}

export type SearchCriteria = 
  | { type: 'address'; value: string }
  | { type: 'apn'; value: string };

// --- Authentication Types ---

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt: string;
  
  // Usage tracking
  requestCount: number;
  maxRequests: number;
  lastRequestDate: string; // ISO Date string to track month changes
}

export interface AuthResponse {
  user: User;
  token: string; // Mock token for now
}
