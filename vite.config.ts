import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { tempoVitePlugin } from "tempo-sdk";

export default defineConfig({
  plugins: [tempoVitePlugin(), react()],
  server: {
    port: 3000
  }
});
