import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  OPEN_BANKING_PROVIDERS,
  type OpenBankingProvider,
} from './open-banking-provider.interface.js';

@Injectable()
export class OpenBankingService {
  constructor(
    @Inject(OPEN_BANKING_PROVIDERS)
    private readonly providers: OpenBankingProvider[],
  ) {}

  getProviderIds(): string[] {
    return this.providers.map((provider) => provider.id);
  }

  getProvider(id: string): OpenBankingProvider {
    const provider = this.providers.find((provider) => provider.id === id);

    if (!provider) {
      throw new NotFoundException(`Unknown open banking provider: ${id}`);
    }

    return provider;
  }
}
