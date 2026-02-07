import { getPreferenceValues } from "@raycast/api";

export interface Preferences {
  clientId: string;
  clientSecret: string;
}

export function getPreferences(): Preferences {
  return getPreferenceValues<Preferences>();
}
