export interface OperatorProfile {
  name: string;
  badge: string;
  area: string;
}

const OPERATOR_STORAGE_KEY = 'qr-checkpoint-operator-profile';

export function getSavedOperatorProfile(): OperatorProfile | null {
  try {
    const saved = window.localStorage.getItem(OPERATOR_STORAGE_KEY);
    return saved ? JSON.parse(saved) as OperatorProfile : null;
  } catch {
    return null;
  }
}

export function saveOperatorProfile(profile: OperatorProfile) {
  window.localStorage.setItem(OPERATOR_STORAGE_KEY, JSON.stringify(profile));
}
