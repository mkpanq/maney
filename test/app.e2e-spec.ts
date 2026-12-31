import { createPublicKey, verify } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';

const ONE_DAY_MS = 86_400_000; // longer than any allowed token lifetime
const STATUS_URL = '/providers/enable-banking/status';

const application = {
  name: 'Maney test',
  kid: process.env.ENABLE_BANKING_APPLICATION_ID,
  environment: 'SANDBOX',
  redirect_urls: ['https://example.com'],
  active: true,
  countries: ['PL'],
  services: ['AIS'],
};

describe('Open banking providers (e2e)', () => {
  let app: INestApplication<App>;
  let fakeApi: Server;
  let receivedTokens: string[];
  let rejectTokens: boolean;

  beforeAll(async () => {
    fakeApi = createServer((req, res) => {
      const token = req.headers.authorization?.replace('Bearer ', '') ?? '';
      receivedTokens.push(token);

      const accepted =
        !rejectTokens && req.url === '/application' && isValidToken(token);
      res.writeHead(accepted ? 200 : 401, {
        'content-type': 'application/json',
      });
      res.end(
        JSON.stringify(
          accepted ? application : { message: 'secret upstream detail' },
        ),
      );
    });
    await new Promise<void>((resolve) =>
      fakeApi.listen(0, '127.0.0.1', resolve),
    );
    const { port } = fakeApi.address() as AddressInfo;
    vi.stubEnv('ENABLE_BANKING_API_URL', `http://127.0.0.1:${port}`);

    // Imported here because AppModule reads the environment as soon as it is imported.
    const { AppModule } = await import('../src/app.module.js');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    receivedTokens = [];
    rejectTokens = false;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await app?.close();
    fakeApi.closeAllConnections();
    await new Promise((resolve) => fakeApi.close(resolve));
    vi.unstubAllEnvs();
  });

  it('lists the available providers', () => {
    return request(app.getHttpServer())
      .get('/providers')
      .expect(200)
      .expect([{ id: 'enable-banking' }]);
  });

  it('returns the status of the banking provider', () => {
    return request(app.getHttpServer())
      .get(STATUS_URL)
      .expect(200)
      .expect({ name: 'Maney test', environment: 'SANDBOX', active: true });
  });

  it('answers 404 for a provider that does not exist', async () => {
    await request(app.getHttpServer())
      .get('/providers/nope/status')
      .expect(404);

    expect(receivedTokens).toEqual([]);
  });

  it('keeps working after the token expires by sending a new one', async () => {
    await request(app.getHttpServer()).get(STATUS_URL).expect(200);
    vi.setSystemTime(Date.now() + ONE_DAY_MS);
    await request(app.getHttpServer()).get(STATUS_URL).expect(200);

    const [first, second] = receivedTokens;
    expect(isValidToken(first)).toBe(false);
    expect(isValidToken(second)).toBe(true);
  });

  it('answers 502 without upstream details when Enable Banking rejects us', async () => {
    rejectTokens = true;

    const response = await request(app.getHttpServer())
      .get(STATUS_URL)
      .expect(502);

    expect(response.text).not.toContain('secret upstream detail');
  });
});

function isValidToken(token: string): boolean {
  const [header, payload, signature] = token.split('.');
  if (!signature) return false;

  const { kid } = decode(header);
  const { iss, aud, exp } = decode(payload);
  const isSigned = verify(
    'RSA-SHA256',
    Buffer.from(`${header}.${payload}`),
    createPublicKey(process.env.ENABLE_BANKING_PRIVATE_KEY!),
    Buffer.from(signature, 'base64url'),
  );

  return (
    isSigned &&
    kid === process.env.ENABLE_BANKING_APPLICATION_ID &&
    iss === 'enablebanking.com' &&
    aud === 'api.enablebanking.com' &&
    exp > Date.now() / 1000
  );
}

function decode(part: string) {
  return JSON.parse(Buffer.from(part, 'base64url').toString());
}
