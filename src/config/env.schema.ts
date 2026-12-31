import { createPrivateKey } from 'node:crypto';
import { z } from 'zod';

function isRsaPrivateKey(pem: string): boolean {
  try {
    return createPrivateKey(pem).asymmetricKeyType === 'rsa';
  } catch {
    return false;
  }
}

const MAX_JWT_TTL_SECONDS = 86_400; // 24 hours, the limit set by Enable Banking

export const envSchema = z.object({
  ENABLE_BANKING_APPLICATION_ID: z.uuid(),
  ENABLE_BANKING_PRIVATE_KEY: z
    .string()
    .refine(
      isRsaPrivateKey,
      'must be an unencrypted RSA private key in PEM format',
    ),
  ENABLE_BANKING_JWT_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .max(MAX_JWT_TTL_SECONDS)
    .default(3600),
  ENABLE_BANKING_API_URL: z
    .url({ protocol: /^https?$/ })
    .default('https://api.enablebanking.com'),
});

export type Env = z.infer<typeof envSchema>;
