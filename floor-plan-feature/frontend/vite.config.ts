import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // Bind IPv4 explicitly. Left to itself Vite binds only [::1] on Windows, and
    // a browser that resolves localhost to 127.0.0.1 gets connection-refused.
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      // Regex, not a prefix: a bare "/api" also swallows the request for the
      // `api.ts` module itself, which 404s and leaves a blank page.
      "^/api/": "http://127.0.0.1:3001",
    },
  },
});
