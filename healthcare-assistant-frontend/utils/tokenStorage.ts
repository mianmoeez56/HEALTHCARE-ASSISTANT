import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

function canUseLocalStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export async function getToken(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (!canUseLocalStorage()) return null;
    return window.localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

export async function setToken(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (!canUseLocalStorage()) return;
    window.localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function deleteToken(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (!canUseLocalStorage()) return;
    window.localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
