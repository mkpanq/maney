import { generateKeyPairSync, randomUUID, verify } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ConfigModule } from '@nestjs/config';
import { HttpClient } from '@nestjs/http-client';
import { Test, type TestingModule } from '@nestjs/testing';
import { envSchema } from '../../../config/env.schema.js';
import { EnableBankingModule } from './enable-banking.module.js';

const applicationId = randomUUID();
const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const TTL = 3600;
const START = new Date('2026-01-01T00:00:00Z');

describe('EnableBankingModule HTTP client', () => {
  let fakeApi: Server;
  let module: TestingModule;
  let http: HttpClient;
  let responseStatus: number;
  let received: { url?: string; authorization?: string }[];

  beforeEach(async () => {
    vi.useFakeTimers({ now: START, toFake: ['Date'] });

    received = [];
    responseStatus = 200;
    fakeApi = createServer((req, res) => {
      received.push({
        url: req.url,
        authorization: req.headers.authorization,
      });
      res.statusCode = responseStatus;
      res.setHeader('content-type', 'application/json');
      res.end('{"ok":true}');
    });
    await new Promise<void>((resolve) =>
      fakeApi.listen(0, '127.0.0.1', resolve),
    );
    const { port } = fakeApi.address() as AddressInfo;

    vi.stubEnv('ENABLE_BANKING_APPLICATION_ID', applicationId);
    vi.stubEnv('ENABLE_BANKING_PRIVATE_KEY', privateKey);
    vi.stubEnv('ENABLE_BANKING_JWT_TTL_SECONDS', String(TTL));
    vi.stubEnv('ENABLE_BANKING_API_URL', `http://127.0.0.1:${port}`);

    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          validationSchema: envSchema,
        }),
        EnableBankingModule,
      ],
    }).compile();
    await module.init();

    http = module.get(HttpClient, { strict: false });
  });

  afterEach(async () => {
    await module?.close();
    fakeApi.closeAllConnections();
    await new Promise((resolve) => fakeApi.close(resolve));
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('calls the configured API with a correctly signed bearer token', async () => {
    const response = await http.get('/application');

    expect(response.data).toEqual({ ok: true });
    expect(received).toHaveLength(1);
    expect(received[0].url).toBe('/application');

    const [scheme, token] = received[0].authorization!.split(' ');
    const [header, payload, signature] = token.split('.');
    expect(scheme).toBe('Bearer');
    expect(JSON.parse(Buffer.from(header, 'base64url').toString()).kid).toBe(
      applicationId,
    );
    expect(
      verify(
        'RSA-SHA256',
        Buffer.from(`${header}.${payload}`),
        publicKey,
        Buffer.from(signature, 'base64url'),
      ),
    ).toBe(true);
  });

  it('sends the same token until it expires, then a new one', async () => {
    await http.get('/application');
    await http.get('/application');
    vi.setSystemTime(START.getTime() + TTL * 1000);
    await http.get('/application');

    const [first, second, afterExpiry] = received.map((r) => r.authorization);
    expect(second).toBe(first);
    expect(afterExpiry).toMatch(/^Bearer /);
    expect(afterExpiry).not.toBe(first);
  });

  it('does not repeat a rejected request', async () => {
    responseStatus = 429;

    await expect(http.get('/application')).rejects.toThrow();
    expect(received).toHaveLength(1);
  });
});
