import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The Studio app. `npm run studio:web` builds it into ../public, which the
// Worker serves. `npm run studio:web:dev` runs it with hot reload against a
// local `wrangler dev` on :8787.
export default defineConfig({
  root: __dirname,
  plugins: [react()],
  build: { outDir: "../public", emptyOutDir: true, sourcemap: false },
  server: {
    port: 5173,
    proxy: {
      "/studio-api": "http://127.0.0.1:8787",
      "/agents": { target: "ws://127.0.0.1:8787", ws: true, changeOrigin: true },
    },
  },
});
