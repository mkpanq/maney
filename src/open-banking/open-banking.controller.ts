import { Controller, Get, Param } from '@nestjs/common';
import { OpenBankingService } from './open-banking.service.js';
import type { ProviderStatus } from './provider-status.type.js';

// shortcut: public endpoints, protect them before deploying
@Controller('providers')
export class OpenBankingController {
  constructor(private readonly openBanking: OpenBankingService) {}

  @Get()
  getProviders(): { id: string }[] {
    return this.openBanking.getProviderIds().map((id) => ({ id }));
  }

  @Get(':id/status')
  getProviderStatus(@Param('id') id: string): Promise<ProviderStatus> {
    return this.openBanking.getProvider(id).getApiApplicationStatus();
  }
}
