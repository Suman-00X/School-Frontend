import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

/* The dev server proxies the backend, so the browser sees one origin.
   /files/signed serves uploaded files (logo, documents) when the backend stores them on local disk;
   run the backend with APP_URL=http://localhost:5173 so its signed links point here. */
const backend = process.env.VITE_API_PROXY ?? "http://127.0.0.1:3000";
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) }
  },
  /* Pages are lazy (each module's pages/lazy.ts), so each loads its own chunk on first visit.
     React, the router and TanStack Query go in one vendor chunk and the icons in another: they
     change rarely, so browsers keep them across releases. */
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor",
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|@tanstack)[\\/]/,
              priority: 2
            },
            { name: "icons", test: /node_modules[\\/]lucide-react[\\/]/, priority: 1 }
          ]
        }
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      "/api": { target: backend, changeOrigin: true },
      "/files/signed": { target: backend, changeOrigin: true }
    }
  }
});
