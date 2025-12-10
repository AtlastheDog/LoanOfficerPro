import { GoogleGenAI } from "@google/genai";
import { Property, TransactionEvent } from "../types";

// This service uses the Gemini API.
// It requires an API key in process.env.API_KEY.

const apiKey = process.env.API_KEY;

export const findDocumentSources = async (property: Property, recentTransactions: TransactionEvent[]): Promise<string> => {
  if (!apiKey) {
    console.warn("Gemini API Key is missing.");
    return "AI Assistant unavailable: Missing API Key.";
  }

  const ai = new GoogleGenAI({ apiKey });

  // Construct a prompt to find document sources
  const prompt = `
    You are an expert real estate paralegal assistant specializing in public records research.
    Your task is to help a loan officer find official county websites by generating precise Google search queries.
    You MUST NOT provide direct URLs, as you cannot verify them. Instead, provide a search query in the format [search_query: "your generated query here"].

    ---
    **Example of a High-Quality Response:**

    ### Key Portals
    - **County Recorder/Clerk's Office:** [search_query: "Eagle County Colorado official records search"]
    - **County Tax Assessor/Collector's Office:** [search_query: "Eagle County Colorado property tax assessor search"]
    - **County GIS/Mapping Service:** [search_query: "Eagle County Colorado GIS property map"]

    ### Owner Search Guide
    1. **Primary Search Action:** [search_query: "Eagle County Colorado grantor grantee official records search"]
    2. **Search Instructions:** "After finding the search portal, look for a 'Grantor/Grantee' or 'Name Search' option. Enter the owner's name, set a date range for the last 10 years, and search."
    3. **Key Document Types:** DEED OF TRUST, GRANT DEED, LIEN, RELEASE OF LIEN, WARRANTY DEED, QUIT CLAIM DEED, FORECLOSURE
    ---

    Now, based on that example, generate a response for the following property:

    **Property Location:**
    - Address: ${property.address.street}, ${property.address.city}, ${property.address.state} ${property.address.zip}
    - County: ${property.address.county || '(County not provided, please infer from city/state)'}
    - Owner Name: ${property.owner.name}

    Your response must be structured in two parts using specific headings and the [search_query: "..."] format:

    ### Key Portals
    Provide a bulleted list of search queries to find the main online resources:
    - **County Recorder/Clerk's Office:** [search_query: "query to find the recorder's office"]
    - **County Tax Assessor/Collector's Office:** [search_query: "query to find the tax assessor's office"]
    - **County GIS/Mapping Service:** [search_query: "query to find the GIS portal"]

    ### Owner Search Guide
    Provide a step-by-step guide for searching for documents by the owner's name.
    1. **Primary Search Action:** Provide the best search query to find the name search portal directly: [search_query: "query to find the official records name search page"]
    2. **Search Instructions:** Give clear, concise instructions for using the portal once found.
    3. **Key Document Types:** List the most important document types a loan officer should look for.

    Format your entire response in clear, easy-to-read Markdown. Use the exact headings "### Key Portals" and "### Owner Search Guide".
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Could not generate document source list.";
  } catch (error) {
    console.error("Gemini document source search failed:", error);
    return "An error occurred while searching for document sources.";
  }
};