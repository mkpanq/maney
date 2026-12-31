import { Inject, Injectable } from '@nestjs/common';
import type {
  HttpClientInterceptor,
  HttpHandler,
  HttpRequest,
} from '@nestjs/http-client';
import {
  TOKEN_PROVIDER,
  type TokenProvider,
} from './token-provider.interface.js';

@Injectable()
export class AuthInterceptor implements HttpClientInterceptor {
  constructor(
    @Inject(TOKEN_PROVIDER) private readonly tokenProvider: TokenProvider,
  ) {}

  async intercept(request: HttpRequest, next: HttpHandler): Promise<Response> {
    const token = await this.tokenProvider.getToken();
    request.headers.set('authorization', `Bearer ${token}`);

    return next(request);
  }
}
