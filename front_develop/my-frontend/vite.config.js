import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 6180,
    strictPort: true,
    allowedHosts: ["shark"],  // ←← 允许 shark 访问
  },
})

