import { Injectable } from '@nestjs/common';
import type {
  HttpClientInterceptor,
  HttpHandler,
  HttpRequest,
} from '@nestjs/http-client';
import { EnableBankingAuthService } from './enable-banking-auth.service.js';

@Injectable()
export class EnableBankingAuthInterceptor implements HttpClientInterceptor {
  constructor(private readonly authService: EnableBankingAuthService) {}

  intercept(request: HttpRequest, next: HttpHandler): Promise<Response> {
    request.headers.set(
      'authorization',
      `Bearer ${this.authService.getToken()}`,
    );

    return next(request);
  }
}
