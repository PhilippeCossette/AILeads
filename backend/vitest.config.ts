import { defineConfig } from 'vitest/config'

// Dummy env for tests so they never need (or touch) a real .env / database.
export default defineConfig({
  test: {
    env: {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
      BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-123',
      BETTER_AUTH_URL: 'http://localhost:3001',
      FRONTEND_URL: 'http://localhost:3000',
      TWILIO_ACCOUNT_SID: 'ACtest',
      TWILIO_AUTH_TOKEN: 'test-twilio-token',
      PUBLIC_API_URL: 'https://api.test',
      DEEPGRAM_API_KEY: 'test-deepgram-key',
      ANTHROPIC_API_KEY: 'test-anthropic-key',
      ANTHROPIC_MODEL: 'test-model',
    },
  },
})
