import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClientModule } from '@nestjs/http-client';
import type { Env } from '../config/env.schema.js';
import { JwtModule } from '../jwt/jwt.module.js';
import { EnableBankingAuthInterceptor } from './auth/enable-banking-auth.interceptor.js';
import { EnableBankingAuthService } from './auth/enable-banking-auth.service.js';
import { EnableBankingService } from './enable-banking.service.js';

@Module({
  imports: [
    JwtModule,
    HttpClientModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        baseUrl: config.get('ENABLE_BANKING_API_URL', { infer: true }),
        timeout: '30s', // the client has no timeout by default
      }),
      interceptors: [EnableBankingAuthInterceptor],
    }),
  ],
  providers: [
    EnableBankingAuthService,
    EnableBankingAuthInterceptor,
    EnableBankingService,
  ],
  exports: [EnableBankingService],
})
export class EnableBankingModule {}
