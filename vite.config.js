import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    proxy: {
      // Browser calls /api/... on :5173, Vite forwards to your ASP.NET app.
      "/api": {
        target: "http://localhost:5099/", // REPLACE with applicationUrl from Properties/launchSettings.json
        changeOrigin: true,
        secure: false, // accept the self-signed dev certificate
      },
    },
  },
})
