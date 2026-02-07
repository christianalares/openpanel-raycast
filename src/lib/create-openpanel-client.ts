import { OpenpanelSDK } from './openpanel-sdk';
import { getPreferences } from '../utils/preferences';

const DEFAULT_BASE_URL = 'https://api.openpanel.dev';

export function createOpenpanelClient(baseUrl?: string): OpenpanelSDK {
  const { clientId, clientSecret } = getPreferences();

  if (!clientId || !clientSecret) {
    throw new Error('Client ID and Client Secret are required. Please configure them in extension preferences.');
  }

  return new OpenpanelSDK({
    baseUrl: baseUrl ?? DEFAULT_BASE_URL,
    clientId,
    clientSecret,
  });
}
