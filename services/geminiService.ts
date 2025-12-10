import { GoogleGenAI } from "@google/genai";
import { Property } from "../types";

// This service uses the Gemini API to analyze property data.
// It requires an API key in process.env.API_KEY.

const apiKey = process.env.API_KEY; 

export const analyzePropertyRisks = async (property: Property): Promise<string> => {
  if (!apiKey) {
    console.warn("Gemini API Key is missing.");
    return "AI Analysis unavailable: Missing API Key.";
  }

  const ai = new GoogleGenAI({ apiKey });

  // Construct a prompt with the property data
  const prompt = `
    You are an expert Senior Underwriter and Loan Officer assistant. 
    Analyze the following property data for a potential mortgage refinance.
    
    Property: ${property.address.street}, ${property.address.city}
    AVM: $${property.avm.amount.toLocaleString()} (Confidence: ${property.avm.confidenceScore})
    Lien Count: ${property.lienSummary.totalCount}
    
    Transaction History (Mortgages & Sales):
    ${JSON.stringify(property.transactionHistory.map(t => ({
      date: t.recordingDate,
      type: t.documentType,
      category: t.eventCategory,
      amount: t.originalAmount,
      party: t.lenderOrBuyerName,
      status: t.status
    })))}

    Tax History Summary:
    Last 3 years statuses: ${property.taxHistory.slice(0, 3).map(t => `${t.year}: ${t.status}`).join(', ')}

    Please provide a concise analysis covering:
    1. Valuation Strength (AVM vs recent liens/sales)
    2. Transaction Risk (Frequent turnover? Foreclosures? Complex lien position?)
    3. Tax Status (Any delinquencies?)
    4. Refinance Opportunity (Based on rates/dates if visible)

    Keep it professional, bulleted, and under 200 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Analysis could not be generated.";
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    return "An error occurred while generating the analysis.";
  }
};
