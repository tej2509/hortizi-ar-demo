import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const extraHosts = (env.VITE_ALLOWED_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean)

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: false,
      // Explicitly trusted hosts only; extend via VITE_ALLOWED_HOSTS in .env.local
      allowedHosts: ['localhost', '127.0.0.1', '[::1]', ...extraHosts],
    },
    build: {
      target: 'es2022',
      sourcemap: true,
    },
  }
})
