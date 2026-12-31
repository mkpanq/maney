import { Module } from '@nestjs/common';
import { JwtModule } from '../jwt/jwt.module.js';
import { EnableBankingAuthService } from './enable-banking-auth.service.js';

@Module({
  imports: [JwtModule],
  providers: [EnableBankingAuthService],
})
export class EnableBankingModule {}
