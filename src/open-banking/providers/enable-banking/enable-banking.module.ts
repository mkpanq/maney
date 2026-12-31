import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClientModule } from '@nestjs/http-client';
import type { Env } from '../../../config/env.schema.js';
import { JwtModule } from '../../../jwt/jwt.module.js';
import { AuthInterceptor } from './auth/auth.interceptor.js';
import { JwtTokenProvider } from './auth/token-providers/jwt-token.provider.js';
import { TOKEN_PROVIDER } from './auth/token-provider.interface.js';
import { EnableBankingProvider } from './enable-banking.provider.js';

@Module({
  imports: [
    JwtModule,
    HttpClientModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        baseUrl: config.get('ENABLE_BANKING_API_URL', { infer: true }),
        timeout: '30s', // the client has no timeout by default
        retry: false, // banks allow few fetches a day, so callers decide when to retry
      }),
      interceptors: [AuthInterceptor],
    }),
  ],
  providers: [
    { provide: TOKEN_PROVIDER, useClass: JwtTokenProvider },
    AuthInterceptor,
    EnableBankingProvider,
  ],
  exports: [EnableBankingProvider],
})
export class EnableBankingModule {}
