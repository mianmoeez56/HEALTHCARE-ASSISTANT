/**
 * Central config — change API_BASE_URL to switch between local dev and production.
 *
 * Local dev (Expo Go on physical device): use your machine's LAN IP, e.g. http://192.168.1.x:8000
 * Local dev (Android emulator):           http://10.0.2.2:8000
 * Production (EC2):                        https://your-domain.com
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000';
