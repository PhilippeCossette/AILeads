// Backend origin (public). The REST API lives under /api, Better Auth under /api/auth.
export const BACKEND_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3001'
