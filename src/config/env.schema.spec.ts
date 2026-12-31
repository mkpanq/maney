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
  ENABLE_BANKING_APPLICATION_ID: randomUUID(),
  ENABLE_BANKING_PRIVATE_KEY: privateKey,
  ENABLE_BANKING_JWT_TTL_SECONDS: '7200',
  ENABLE_BANKING_API_URL: 'http://localhost:4000',
};

describe('envSchema', () => {
  it('accepts valid values and turns the token lifetime into a number', () => {
    expect(envSchema.parse(validEnv)).toEqual({
      ...validEnv,
      ENABLE_BANKING_JWT_TTL_SECONDS: 7200,
    });
  });

  it('defaults the token lifetime to one hour', () => {
    expect(
      envSchema.parse({
        ...validEnv,
        ENABLE_BANKING_JWT_TTL_SECONDS: undefined,
      }).ENABLE_BANKING_JWT_TTL_SECONDS,
    ).toBe(3600);
  });

  it('defaults to the real Enable Banking API', () => {
    expect(
      envSchema.parse({ ...validEnv, ENABLE_BANKING_API_URL: undefined })
        .ENABLE_BANKING_API_URL,
    ).toBe('https://api.enablebanking.com');
  });

  it.each(['', 'api.enablebanking.com', 'ftp://api.enablebanking.com'])(
    'rejects an API address of "%s"',
    (ENABLE_BANKING_API_URL) => {
      expect(
        envSchema.safeParse({ ...validEnv, ENABLE_BANKING_API_URL }).success,
      ).toBe(false);
    },
  );

  it('accepts a token lifetime of exactly 24 hours', () => {
    expect(
      envSchema.safeParse({
        ...validEnv,
        ENABLE_BANKING_JWT_TTL_SECONDS: '86400',
      }).success,
    ).toBe(true);
  });

  it.each(['86401', '0', '-1', '1.5', '', 'soon'])(
    'rejects a token lifetime of "%s"',
    (ENABLE_BANKING_JWT_TTL_SECONDS) => {
      expect(
        envSchema.safeParse({ ...validEnv, ENABLE_BANKING_JWT_TTL_SECONDS })
          .success,
      ).toBe(false);
    },
  );

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['not a UUID', 'my-app'],
  ])(
    'rejects an application id that is %s',
    (_, ENABLE_BANKING_APPLICATION_ID) => {
      expect(
        envSchema.safeParse({ ...validEnv, ENABLE_BANKING_APPLICATION_ID })
          .success,
      ).toBe(false);
    },
  );

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['not a PEM', 'nonsense'],
    ['a public key', publicKey],
    ['not RSA', ecKey],
  ])('rejects a key that is %s', (_, ENABLE_BANKING_PRIVATE_KEY) => {
    expect(
      envSchema.safeParse({ ...validEnv, ENABLE_BANKING_PRIVATE_KEY }).success,
    ).toBe(false);
  });
});
