import { generateKeyPairSync, verify } from 'node:crypto';
import type { JwtOptions } from './jwt-options.interface.js';
import { JwtService } from './jwt.service.js';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const TTL = 7200;
const START = new Date('2026-01-01T00:00:00Z');
const startSeconds = START.getTime() / 1000;

const options: JwtOptions = {
  header: { typ: 'JWT', alg: 'RS256', kid: 'my-key' },
  claims: { iss: 'someone', aud: 'some-api' },
  ttlSeconds: TTL,
  privateKey,
};

function decode(part: string): unknown {
  return JSON.parse(Buffer.from(part, 'base64url').toString());
}

function setSecondsAfterStart(seconds: number): void {
  vi.setSystemTime(START.getTime() + seconds * 1000);
}

describe('JwtService', () => {
  const service = new JwtService();

  beforeEach(() => {
    vi.useFakeTimers({ now: START, toFake: ['Date'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates a token with the header, claims, issue time and expiry', () => {
    const [header, payload] = service.getToken(undefined, options).split('.');

    expect(decode(header)).toEqual(options.header);
    expect(decode(payload)).toEqual({
      ...options.claims,
      iat: startSeconds,
      exp: startSeconds + TTL,
    });
  });

  it('signs the token with the private key', () => {
    const [header, payload, signature] = service
      .getToken(undefined, options)
      .split('.');

    expect(
      verify(
        'RSA-SHA256',
        Buffer.from(`${header}.${payload}`),
        publicKey,
        Buffer.from(signature, 'base64url'),
      ),
    ).toBe(true);
  });

  it('keeps the current token until 60 seconds before it expires', () => {
    const token = service.getToken(undefined, options);

    setSecondsAfterStart(TTL - 61);

    expect(service.getToken(token, options)).toBe(token);
  });

  it.each([
    ['60 seconds before it expires', TTL - 60],
    ['after it has expired', TTL + 1],
  ])('replaces the current token %s', (_, secondsAfterStart) => {
    const token = service.getToken(undefined, options);

    setSecondsAfterStart(secondsAfterStart);
    const [, payload] = service.getToken(token, options).split('.');

    expect(decode(payload)).toMatchObject({
      iat: startSeconds + secondsAfterStart,
      exp: startSeconds + secondsAfterStart + TTL,
    });
  });
});
