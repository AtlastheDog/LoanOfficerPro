import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Load env vars (VITE_* exposed to client, others available here only)
  const env = loadEnv(mode, process.cwd(), "");

  const railsTarget = env.VITE_API_BASE_URL || "http://localhost:3001";

  return {
    plugins: [react()],
    define: {
      // For browser SDKs that expect process.env.API_KEY
      "process.env.API_KEY": JSON.stringify(env.VITE_GOOGLE_API_KEY || ""),
      "process.env.NODE_ENV": JSON.stringify(mode),
    },
    server: {
      port: 5173,
      proxy: {
        // Proxy all API calls to Rails
        "/api": {
          target: "http://localhost:3001",
          changeOrigin: true,
          secure: false,
        },

        // OPTIONAL (not recommended for your main architecture):
        // Only use this if you intentionally want to hit ATTOM from FE during local testing.
        // "/attom-proxy": {
        //   target: "https://api.gateway.attomdata.com",
        //   changeOrigin: true,
        //   rewrite: (path) => path.replace(/^\/attom-proxy/, ""),
        //   secure: false,
        // },
      },
    },
  };
});
