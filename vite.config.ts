import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import legacy from "@vitejs/plugin-legacy";

// Same old-browser setup as the other apps: the Samsung SM-T230 (Android 4.4) only gets the
// legacy (ES5 + polyfills) bundle.
const backend = { "/api": "http://localhost:4004" };

export default defineConfig({
  plugins: [
    react(),
    legacy({
      targets: ["android >= 4.4", "chrome >= 30"],
      renderModernChunks: false,
    }),
  ],
  build: {
    cssTarget: "chrome30",
  },
  // Ports of the suite are fixed (strictPort makes Vite fail instead of silently picking
  // another one), so the apps can link to each other: MasterChef uses 5177 (dev) and 4177
  // (preview), its backend (Rails) 4004. `--host` (see package.json) exposes them on the network.
  server: { port: 5177, strictPort: true, proxy: backend },
  preview: { port: 4177, strictPort: true, proxy: backend },
});
