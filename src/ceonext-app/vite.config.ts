import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// ceonext — new UI, built completely separately from the rest of this repo.
// `npm run build` / electron-builder never invoke this; it's its own
// `build:ceonext` / `dev:ceonext` script (see package.json). Output goes
// straight into src/server/public/ceonext, which the backend already serves
// statically and the existing copy-assets.mjs already copies as-is — zero
// changes needed to either.
export default defineConfig({
  root: import.meta.dirname,
  base: "/ceonext/",
  plugins: [tailwindcss(), react()],
  build: {
    outDir: "../server/public/ceonext",
    emptyOutDir: true,
  },
  server: {
    // Dev server (`npm run dev:ceonext`) proxies everything the app needs
    // from the real backend (running separately via `npm start` on :3100) —
    // API calls, auth cookie, and the reused ceopro assets (LED Dome bot, font,
    // icon libs) — so this never needs its own copy of any of that.
    proxy: {
      "/api": "http://localhost:3100",
      "/preview": "http://localhost:3100",
      "/vendor": "http://localhost:3100",
      "/logo": "http://localhost:3100",
      "/favicon.png": "http://localhost:3100",
    },
  },
});
