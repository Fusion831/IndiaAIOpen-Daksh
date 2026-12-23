import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function parsePort(urlValue: string | undefined, fallback: number): number {
  if (!urlValue) {
    return fallback
  }
  try {
    const parsed = new URL(urlValue)
    return parsed.port ? Number(parsed.port) : fallback
  } catch {
    return fallback
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '')
  const frontendUrl = process.env.FRONTEND_URL ?? env.FRONTEND_URL
  const port = parsePort(frontendUrl, 5173)

  return {
    envDir: '..',
    plugins: [react(), tailwindcss()],
    server: {
      port,
    },
  }
})
