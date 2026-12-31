import type { ProviderStatus } from './provider-status.type.js';

export const OPEN_BANKING_PROVIDERS = Symbol('OPEN_BANKING_PROVIDERS');

export interface OpenBankingProvider {
  readonly id: string;
  getApiApplicationStatus(): Promise<ProviderStatus>;
}
