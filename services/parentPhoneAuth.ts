import {
  getApps,
  initializeApp,
  type FirebaseApp,
} from 'firebase/app';
import {
  getAuth as getWebAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber as signInWithWebPhone,
  signOut as signOutWeb,
  type Auth as WebAuth,
} from 'firebase/auth';
import {
  getAuth as getNativeAuth,
  onAuthStateChanged as onNativeAuthStateChanged,
  signInWithPhoneNumber as signInWithNativePhone,
  signOut as signOutNative,
  type ConfirmationResult as NativeConfirmationResult,
} from '@react-native-firebase/auth';
import { Platform } from 'react-native';

import { isFirebaseClientConfigured, publicConfig } from '@/config/env';

export type ParentPhoneChallenge = {
  readonly normalizedPhone: string;
  confirmCode(code: string): Promise<string>;
  dispose(): void;
};

export function normalizePhoneNumber(value: string): string {
  const asciiDigits = value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  let phone = asciiDigits.replace(
    /[\s().\-\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g,
    '',
  );
  if (phone.startsWith('00')) {
    phone = '+' + phone.slice(2);
  } else if (/^05\d{8}$/.test(phone)) {
    // Convenience for UAE local mobile format 05XXXXXXXX -> +9715XXXXXXXX
    phone = '+971' + phone.slice(1);
  }
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new Error(
      'Enter a phone number with country code, such as +971501234567 or +919876543210.',
    );
  }
  return phone;
}

function getParentWebAuth(): WebAuth {
  const appName = 'tawteen-parent-auth';
  const app: FirebaseApp =
    getApps().find((candidate) => candidate.name === appName) ??
    initializeApp(
      {
        apiKey: publicConfig.firebase.apiKey,
        authDomain: publicConfig.firebase.authDomain || undefined,
        projectId: publicConfig.firebase.projectId,
        storageBucket: publicConfig.firebase.storageBucket || undefined,
        messagingSenderId:
          publicConfig.firebase.messagingSenderId || undefined,
        appId: publicConfig.firebase.appId,
      },
      appName,
    );
  return getWebAuth(app);
}

function getParentNativeAuth() {
  // On native Android/iOS, the student session lives in the pure JS `firebase/auth`
  // SDK (expo-secure-store), so the `[DEFAULT]` native @react-native-firebase/auth
  // instance (initialized automatically from google-services.json with Play Integrity)
  // is completely isolated from the student Google session.
  const nativeAuth = getNativeAuth();
  return nativeAuth;
}

function nativeChallenge(
  confirmation: NativeConfirmationResult,
  normalizedPhone: string,
  onAutoVerified?: (idToken: string, phoneNumber: string) => void,
): ParentPhoneChallenge {
  let disposed = false;
  let unsubscribe: (() => void) | null = null;
  if (onAutoVerified) {
    const auth = getParentNativeAuth();
    unsubscribe = onNativeAuthStateChanged(auth, (user) => {
      if (disposed || !user || !user.phoneNumber) return;
      if (user.phoneNumber.replace(/\s+/g, '') !== normalizedPhone) return;
      disposed = true;
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      void user
        .getIdToken()
        .then((token) => onAutoVerified(token, normalizedPhone))
        .catch(() => undefined);
    });
  }
  return {
    normalizedPhone,
    async confirmCode(code) {
      disposed = true;
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      const credential = await confirmation.confirm(code.trim());
      if (!credential) {
        const current = getParentNativeAuth().currentUser;
        if (current) return current.getIdToken();
        throw new Error('Verification code could not be confirmed.');
      }
      return credential.user.getIdToken();
    },
    dispose() {
      disposed = true;
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
    },
  };
}

export async function getExistingParentPhoneSession(): Promise<{
  readonly idToken: string;
  readonly phoneNumber: string;
} | null> {
  if (!isFirebaseClientConfigured()) return null;
  try {
    if (Platform.OS !== 'web') {
      const user = getParentNativeAuth().currentUser;
      if (!user || !user.phoneNumber) return null;
      const idToken = await user.getIdToken();
      return { idToken, phoneNumber: user.phoneNumber };
    }
    const existing = getApps().find((c) => c.name === 'tawteen-parent-auth');
    if (!existing) return null;
    const user = getWebAuth(existing).currentUser;
    if (!user || !user.phoneNumber) return null;
    const idToken = await user.getIdToken();
    return { idToken, phoneNumber: user.phoneNumber };
  } catch {
    return null;
  }
}

function formatPhoneAuthError(error: unknown, language: 'en' | 'ar'): Error {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw.includes('too-many-requests')) {
    return new Error(
      language === 'ar'
        ? 'أوقف نظام الحماية إرسال رسائل SMS جديدة مؤقتاً بعد عدة محاولات متتالية لنفس الرقم. يرجى الانتظار بضع دقائق ثم المحاولة مرة أخرى.'
        : 'Firebase temporarily paused new SMS codes to this device/number after several consecutive requests. Please wait a few minutes and try again.',
    );
  }
  return error instanceof Error ? error : new Error(raw || 'Phone verification failed.');
}

export async function startParentPhoneVerification(
  phoneNumber: string,
  language: 'en' | 'ar',
  options?: {
    readonly forceResend?: boolean;
    readonly onAutoVerified?: (idToken: string, phoneNumber: string) => void;
  },
): Promise<ParentPhoneChallenge> {
  if (!isFirebaseClientConfigured()) {
    throw new Error('Firebase Phone Authentication is not configured.');
  }
  const phone = normalizePhoneNumber(phoneNumber);
  if (Platform.OS !== 'web') {
    const auth = getParentNativeAuth();
    auth.languageCode = language;
    try {
      const confirmation = options?.forceResend
        ? await (
            auth as unknown as {
              signInWithPhoneNumber(
                p: string,
                forceResend?: boolean,
              ): Promise<NativeConfirmationResult>;
            }
          ).signInWithPhoneNumber(phone, true)
        : await signInWithNativePhone(auth, phone);
      return nativeChallenge(confirmation, phone, options?.onAutoVerified);
    } catch (error) {
      throw formatPhoneAuthError(error, language);
    }
  }

  const auth = getParentWebAuth();
  auth.languageCode = language;
  const container = document.getElementById('parent-phone-recaptcha');
  if (!container) {
    throw new Error('Phone verification could not initialize. Please retry.');
  }
  container.innerHTML = '';
  const verifier = new RecaptchaVerifier(auth, container, {
    size: 'normal',
  });
  try {
    const confirmation = await signInWithWebPhone(auth, phone, verifier);
    return {
      normalizedPhone: phone,
      async confirmCode(code) {
        const credential = await confirmation.confirm(code.trim());
        return credential.user.getIdToken();
      },
      dispose() {
        verifier.clear();
      },
    };
  } catch (error) {
    verifier.clear();
    throw formatPhoneAuthError(error, language);
  }
}

export async function signOutParentPhone(): Promise<void> {
  if (!isFirebaseClientConfigured()) return;
  if (Platform.OS !== 'web') {
    await signOutNative(getParentNativeAuth()).catch(() => undefined);
    return;
  }
  const existing = getApps().find((c) => c.name === 'tawteen-parent-auth');
  if (existing) {
    await signOutWeb(getWebAuth(existing)).catch(() => undefined);
  }
}
