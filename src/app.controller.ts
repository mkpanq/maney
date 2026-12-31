import { Controller, Get } from '@nestjs/common';
import type { Application } from './enable-banking/application.type.js';
import { EnableBankingService } from './enable-banking/enable-banking.service.js';

@Controller()
export class AppController {
  constructor(private readonly enableBanking: EnableBankingService) {}

  // shortcut: public connection check, remove or protect it before deploying
  @Get()
  getApplication(): Promise<Application> {
    return this.enableBanking.getApplication();
  }
}
