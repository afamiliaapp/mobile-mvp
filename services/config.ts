import { Platform } from 'react-native';

const PRODUCTION_API_URL = 'https://api-server-mvp-jed-production.up.railway.app';

// The API running on this computer, as seen from the Android emulator or iOS simulator
const LOCAL_API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';

export const API_BASE_URL = __DEV__ ? LOCAL_API_URL : PRODUCTION_API_URL;

export function resolveMediaUrl(path?: string | null): string | null {
  if (!path) {
    return null;
  }
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('file://')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}
