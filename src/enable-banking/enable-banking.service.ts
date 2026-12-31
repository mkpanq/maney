import { Injectable } from '@nestjs/common';
import { HttpClient, toHttpException } from '@nestjs/http-client';
import type { Application } from './application.type.js';

@Injectable()
export class EnableBankingService {
  constructor(private readonly http: HttpClient) {}

  async getApplication(): Promise<Application> {
    try {
      const { data } = await this.http.get<Application>('/application');

      return data;
    } catch (error) {
      throw toHttpException(error);
    }
  }
}
