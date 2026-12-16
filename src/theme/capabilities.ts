import { AccessibilityInfo, Platform } from 'react-native';
import * as Device from 'expo-device';

export type GlassTier = 'native' | 'blur' | 'solid';

const IOS_NATIVE_GLASS_MAJOR = 26;
const ANDROID_BLUR_API = 31;
const LOW_RAM_BYTES = 3 * 1024 * 1024 * 1024;

function osMajor(): number {
  const version = Platform.Version;
  const major = parseInt(String(version), 10);
  return Number.isNaN(major) ? 0 : major;
}

export function supportsNativeGlass(): boolean {
  return Platform.OS === 'ios' && osMajor() >= IOS_NATIVE_GLASS_MAJOR;
}

export function supportsBlur(): boolean {
  if (Platform.OS === 'ios') return true;
  return Platform.OS === 'android' && osMajor() >= ANDROID_BLUR_API;
}

export function isLowRamDevice(): boolean {
  const total = Device.totalMemory;
  return typeof total === 'number' && total > 0 && total < LOW_RAM_BYTES;
}

export async function resolveGlassTier(): Promise<GlassTier> {
  const reduceTransparency = await AccessibilityInfo.isReduceTransparencyEnabled();
  if (reduceTransparency || isLowRamDevice()) return 'solid';
  if (supportsNativeGlass()) return 'native';
  if (supportsBlur()) return 'blur';
  return 'solid';
}
