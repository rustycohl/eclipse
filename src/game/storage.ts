import { CampaignState } from './types';

const SAVE_KEY = 'eclipse_dome_nine_campaign_v1';

export function saveCampaign(state: CampaignState): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadCampaign(): CampaignState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CampaignState;
    if (!parsed || !parsed.buildings || !parsed.operatives) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hasSavedCampaign(): boolean {
  return loadCampaign() !== null;
}

export function clearSavedCampaign(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(SAVE_KEY);
    }
  } catch {
    // ignore
  }
}
