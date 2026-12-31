import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { JwtService } from '../../../../../jwt/jwt.service.js';
import { JwtTokenProvider } from './jwt-token.provider.js';

const applicationId = randomUUID();
const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const TTL = 7200;
const START = new Date('2026-01-01T00:00:00Z');
const startSeconds = START.getTime() / 1000;

function decode(part: string): unknown {
  return JSON.parse(Buffer.from(part, 'base64url').toString());
}

function setSecondsAfterStart(seconds: number): void {
  vi.setSystemTime(START.getTime() + seconds * 1000);
}

describe('JwtTokenProvider', () => {
  let service: JwtTokenProvider;

  beforeEach(async () => {
    vi.useFakeTimers({ now: START, toFake: ['Date'] });

    const module = await Test.createTestingModule({
      providers: [
        JwtTokenProvider,
        JwtService,
        {
          provide: ConfigService,
          useValue: new ConfigService({
            ENABLE_BANKING_APPLICATION_ID: applicationId,
            ENABLE_BANKING_PRIVATE_KEY: privateKey,
            ENABLE_BANKING_JWT_TTL_SECONDS: TTL,
          }),
        },
      ],
    }).compile();

    service = module.get(JwtTokenProvider);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates a token with the header and claims Enable Banking requires', () => {
    const [header, payload] = service.getToken().split('.');

    expect(decode(header)).toEqual({
      typ: 'JWT',
      alg: 'RS256',
      kid: applicationId,
    });
    expect(decode(payload)).toEqual({
      iss: 'enablebanking.com',
      aud: 'api.enablebanking.com',
      iat: startSeconds,
      exp: startSeconds + TTL,
    });
  });

  it('keeps the same token until it expires, then renews it', () => {
    const token = service.getToken();

    setSecondsAfterStart(TTL / 2);
    expect(service.getToken()).toBe(token);

    setSecondsAfterStart(TTL);
    const renewed = service.getToken();
    expect(renewed).not.toBe(token);
    expect(service.getToken()).toBe(renewed);
  });
});
