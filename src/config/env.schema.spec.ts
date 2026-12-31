import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { envSchema } from './env.schema.js';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const ecKey = generateKeyPairSync('ec', {
  namedCurve: 'P-256',
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
}).privateKey;

const validEnv = {
  APPLICATION_ID: randomUUID(),
  APPLICATION_PEM_CERTIFICATE: privateKey,
};

describe('envSchema', () => {
  it('accepts an application id and an RSA private key', () => {
    expect(envSchema.parse(validEnv)).toEqual(validEnv);
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['not a UUID', 'my-app'],
  ])('rejects an application id that is %s', (_, APPLICATION_ID) => {
    expect(envSchema.safeParse({ ...validEnv, APPLICATION_ID }).success).toBe(
      false,
    );
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['not a PEM', 'nonsense'],
    ['a public key', publicKey],
    ['not RSA', ecKey],
  ])('rejects a key that is %s', (_, APPLICATION_PEM_CERTIFICATE) => {
    expect(
      envSchema.safeParse({ ...validEnv, APPLICATION_PEM_CERTIFICATE }).success,
    ).toBe(false);
  });
});
