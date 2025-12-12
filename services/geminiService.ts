
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Property, TransactionEvent } from "../types";

// This service uses the Gemini API.
// It requires an API key in process.env.API_KEY.

const apiKey = process.env.API_KEY;

export interface UccAnalysisResult {
  riskLevel: 'DETECTED' | 'HIGH' | 'MEDIUM' | 'LOW';
  riskSummary: string;
  potentialFilings: {
    date: string;
    description: string;
    filingType: string;
  }[];
  searchGuide: {
    authorityName: string;
    searchUrlDescription: string;
    searchQuery: string;
    instructions: string;
  };
}

export const analyzeUccRisk = async (property: Property, transactionHistory: TransactionEvent[]): Promise<UccAnalysisResult | null> => {
  if (!apiKey) {
    console.warn("Gemini API Key is missing.");
    return null;
  }

  const ai = new GoogleGenAI({ apiKey });

  // 1. Prepare Data for Context
  // We filter specifically for document types that suggest UCCs (Fixture filings, Solar, HVAC, etc.)
  const contextData = {
    address: `${property.address.street}, ${property.address.city}, ${property.address.state}`,
    owner: property.owner.name,
    transactions: transactionHistory.map(t => ({
      date: t.recordingDate,
      type: t.documentType,
      lender: t.lenderOrBuyerName,
      amount: t.originalAmount
    }))
  };

  const prompt = `
    You are an expert Commercial Loan Underwriter and Public Records Researcher.
    Your goal is to:
    1. Detect potential **UCC (Uniform Commercial Code) Liens** or **Fixture Filings** in the transaction history.
    2. Act as a **Search Navigator** to guide the user to the exact online government portal for **${property.address.state}** where they can verify these liens.

    Analyze the transaction history for: ${contextData.address}.

    **Risk Logic:**
    1. **DETECTED:** If you see "UCC", "FINANCING STATEMENT", "FIXTURE FILING", or "NOTICE OF SOLAR" in the document types.
    2. **HIGH:** If you see lenders known for solar/green energy loans (e.g., "GoodLeap", "Mosaic", "SolarCity", "Sunrun", "PACE", "HERO", "Ygrene") even if the doc type is just "Deed of Trust".
    3. **MEDIUM:** If there are recent small second mortgages or unreleased liens with ambiguous lender names.
    4. **LOW:** If the history is clean or only contains standard institutional mortgages (Wells Fargo, Chase, etc.).

    **Search Guidance Logic:**
    - You must leverage your knowledge of the **${property.address.state} Secretary of State (SOS)** or Department of Revenue website structure.
    - Provide a 'searchQuery' that is highly specific to finding the *UCC Search Portal* for this specific state. Avoid generic queries.
    - Example for CA: "California Secretary of State UCC Connect search"
    - Example for TX: "Texas Secretary of State SOSDirect UCC search"
    - Example for FL: "Florida Secured Transaction Registry UCC search"
    - In 'instructions', mention the specific name of the system or buttons to look for (e.g., "Look for a link titled 'UCC Connect' or 'Business Search'").

    **Output Requirement:**
    Return a structured JSON object.
    
    Data to Analyze:
    ${JSON.stringify(contextData.transactions, null, 2)}
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      riskLevel: {
        type: Type.STRING,
        enum: ['DETECTED', 'HIGH', 'MEDIUM', 'LOW'],
        description: 'The overall risk level of a UCC lien existing.',
      },
      riskSummary: {
        type: Type.STRING,
        description: 'A 1-2 sentence explanation of why this risk level was assigned.',
      },
      potentialFilings: {
        type: Type.ARRAY,
        description: 'List of specific transactions that triggered this flag.',
        items: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING },
            description: { type: Type.STRING, description: "Why this transaction is suspicious (e.g. 'Solar Lender found')" },
            filingType: { type: Type.STRING, description: "The specific document type or Lender name found." }
          }
        }
      },
      searchGuide: {
        type: Type.OBJECT,
        description: 'Instructions on where to find the official UCC records for this specific state.',
        properties: {
          authorityName: { type: Type.STRING, description: "Official name of the state agency (e.g. 'California Secretary of State')." },
          searchUrlDescription: { type: Type.STRING, description: "Description of the URL to look for." },
          searchQuery: { type: Type.STRING, description: "A highly specific Google search query to find the state's UCC portal." },
          instructions: { type: Type.STRING, description: "Specific navigation steps (e.g. 'Select Business Services > UCC Search')." }
        }
      }
    },
    required: ['riskLevel', 'riskSummary', 'searchGuide', 'potentialFilings']
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      },
    });

    const text = response.text; // Fixed: accessing .text property directly, not as method
    if (!text) return null;
    return JSON.parse(text) as UccAnalysisResult;
  } catch (error) {
    console.error("Gemini UCC analysis failed:", error);
    return null;
  }
};
