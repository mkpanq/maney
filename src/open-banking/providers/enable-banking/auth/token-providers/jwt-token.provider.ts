import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../../config/env.schema.js';
import type { JwtOptions } from '../../../../../jwt/jwt-options.type.js';
import { JwtService } from '../../../../../jwt/jwt.service.js';
import type { TokenProvider } from '../token-provider.interface.js';

@Injectable()
export class JwtTokenProvider implements TokenProvider {
  private readonly authConfig: JwtOptions;
  private token?: string;

  constructor(
    config: ConfigService<Env, true>,
    private readonly authService: JwtService,
  ) {
    this.authConfig = {
      header: {
        typ: 'JWT',
        alg: 'RS256',
        kid: config.get('ENABLE_BANKING_APPLICATION_ID', { infer: true }),
      },
      claims: { iss: 'enablebanking.com', aud: 'api.enablebanking.com' },
      ttlSeconds: config.get('ENABLE_BANKING_JWT_TTL_SECONDS', { infer: true }),
      privateKey: config.get('ENABLE_BANKING_PRIVATE_KEY', { infer: true }),
    };
  }

  getToken(): string {
    this.token = this.authService.getToken(this.token, this.authConfig);

    return this.token;
  }
}
