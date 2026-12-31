import { Injectable } from '@nestjs/common';
import { HttpClient, toHttpException } from '@nestjs/http-client';
import type { OpenBankingProvider } from '../../open-banking-provider.interface.js';
import type { ProviderStatus } from '../../provider-status.type.js';
import type { Application } from './application.type.js';

@Injectable()
export class EnableBankingProvider implements OpenBankingProvider {
  readonly id = 'enable-banking';

  constructor(private readonly http: HttpClient) {}

  async getApiApplicationStatus(): Promise<ProviderStatus> {
    const { name, environment, active } = await this.getApplication();

    return { name, environment, active };
  }

  private async getApplication(): Promise<Application> {
    try {
      const { data } = await this.http.get<Application>('/application');

      return data;
    } catch (error) {
      throw toHttpException(error);
    }
  }
}
