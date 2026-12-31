import { Module } from '@nestjs/common';
import {
  OPEN_BANKING_PROVIDERS,
  type OpenBankingProvider,
} from './open-banking-provider.interface.js';
import { OpenBankingController } from './open-banking.controller.js';
import { OpenBankingService } from './open-banking.service.js';
import { EnableBankingModule } from './providers/enable-banking/enable-banking.module.js';
import { EnableBankingProvider } from './providers/enable-banking/enable-banking.provider.js';

// To add a provider: import its module and add its class to `inject`.
@Module({
  imports: [EnableBankingModule],
  controllers: [OpenBankingController],
  providers: [
    {
      provide: OPEN_BANKING_PROVIDERS,
      inject: [EnableBankingProvider],
      useFactory: (...providers: OpenBankingProvider[]) => providers,
    },
    OpenBankingService,
  ],
  exports: [OpenBankingService],
})
export class OpenBankingModule {}
