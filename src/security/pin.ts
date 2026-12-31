import * as SecureStore from 'expo-secure-store';

export const PIN_KEY = 'pennywise_pin';
export const PIN_LENGTH = 4;

export async function getStoredPin(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(PIN_KEY);
  } catch {
    return null;
  }
}

export async function hasStoredPin(): Promise<boolean> {
  const pin = await getStoredPin();
  return typeof pin === 'string' && pin.length === PIN_LENGTH;
}

export async function setStoredPin(pin: string): Promise<void> {
  await SecureStore.setItemAsync(PIN_KEY, pin);
}

export async function clearStoredPin(): Promise<void> {
  await SecureStore.deleteItemAsync(PIN_KEY);
}

export async function verifyStoredPin(input: string): Promise<boolean> {
  const storedPin = await getStoredPin();
  return storedPin !== null && storedPin === input;
}
