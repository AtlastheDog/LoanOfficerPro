
/**
 * Application Configuration
 * 
 * SECURITY WARNING: 
 * Never hardcode API keys in this file if you are pushing to GitHub.
 * Use a .env file locally and access via process.env.
 */

export const CONFIG = {
  /**
   * ATTOM API Key
   * Pulled from environment variables.
   * Create a .env file with: REACT_APP_ATTOM_API_KEY=your_key_here
   */
  ATTOM_API_KEY: process.env.REACT_APP_ATTOM_API_KEY || process.env.ATTOM_API_KEY || '',
  
  /**
   * Rails Backend Configuration
   * When enabled, Auth and Property requests will go to your Rails API.
   */
  BACKEND: {
    ENABLED: false, // Set to TRUE when your Rails server is running
    API_URL: process.env.REACT_APP_API_URL || 'http://localhost:3000/api/v1',
  },

  /**
   * Caching Configuration
   * Strategies to limit API requests and reduce costs.
   */
  CACHE: {
    ENABLED: true,
    // How long to keep data before fetching fresh from API (24 hours is standard for property data)
    DURATION_MS: 24 * 60 * 60 * 1000, 
    // Prefix to distinguish these keys in LocalStorage
    PREFIX: 'lo_pro_cache_v1_'
  }
};
