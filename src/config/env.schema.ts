import { createPrivateKey } from 'node:crypto';
import { z } from 'zod';

function isRsaPrivateKey(pem: string): boolean {
  try {
    return createPrivateKey(pem).asymmetricKeyType === 'rsa';
  } catch {
    return false;
  }
}

export const envSchema = z.object({
  APPLICATION_ID: z.uuid(),
  APPLICATION_PEM_CERTIFICATE: z
    .string()
    .refine(
      isRsaPrivateKey,
      'must be an unencrypted RSA private key in PEM format',
    ),
});
