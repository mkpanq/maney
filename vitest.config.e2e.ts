import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Throwaway credentials: these take precedence over .env, so tests never use the real key.
    env: {
      ENABLE_BANKING_APPLICATION_ID: randomUUID(),
      ENABLE_BANKING_PRIVATE_KEY: generateKeyPairSync('rsa', {
        modulusLength: 2048,
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        publicKeyEncoding: { type: 'spki', format: 'pem' },
      }).privateKey,
    },
  },
});
