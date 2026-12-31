import { createSign } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { JwtOptions } from './jwt-options.interface.js';

const REFRESH_MARGIN_SECONDS = 60; // so a token can't expire while a request is in flight

// Holds no token itself, so several APIs can use it without sharing one.
@Injectable()
export class JwtService {
  getToken(currentToken: string | undefined, options: JwtOptions): string {
    if (!currentToken || this.isTokenExpired(currentToken)) {
      return this.createToken(options);
    }

    return currentToken;
  }

  /** Only reads the expiry; it does not verify the signature. */
  private isTokenExpired(token: string): boolean {
    return nowInSeconds() >= decodePayload(token).exp - REFRESH_MARGIN_SECONDS;
  }

  private createToken({
    header,
    claims,
    ttlSeconds,
    privateKey,
  }: JwtOptions): string {
    const iat = nowInSeconds();
    const exp = iat + ttlSeconds;

    return this.sign(header, { ...claims, iat, exp }, privateKey);
  }

  private sign(header: object, payload: object, privateKey: string): string {
    const unsigned = `${encode(header)}.${encode(payload)}`;
    const signature = createSign('RSA-SHA256')
      .update(unsigned)
      .sign(privateKey, 'base64url');

    return `${unsigned}.${signature}`;
  }
}

function encode(part: object): string {
  return Buffer.from(JSON.stringify(part)).toString('base64url');
}

function decodePayload(token: string): { exp: number } {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
}

function nowInSeconds(): number {
  return Math.floor(Date.now() / 1000);
}
