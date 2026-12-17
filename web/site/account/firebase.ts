// The connection to Firebase, and signing in with a password or Google.
import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser,
  getMultiFactorResolver, GoogleAuthProvider, indexedDBLocalPersistence, initializeAuth, sendEmailVerification, signInWithEmailAndPassword, signInWithPopup,
  TotpMultiFactorGenerator, type MultiFactorError, type User, type UserCredential,
} from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite';
import { field, form } from './dialog.ts';

const app = initializeApp(FIREBASE!);
// Not getAuth(): that would load Google's pop-up script and frame for every visitor, on phones and Safari
// especially. Without a pop-up resolver here, nothing from Google is fetched until Continue with Google is pressed.
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
export const db = getFirestore(app);
if (EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9095', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8185);
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'That email and password do not match.',
  'auth/wrong-password': 'That email and password do not match.',
  'auth/user-not-found': 'That email and password do not match.',
  'auth/invalid-email': 'That is not an email address.',
  'auth/missing-password': 'Type a password.',
  'auth/weak-password': 'Use a password of at least 6 characters.',
  'auth/password-does-not-meet-requirements': 'That password is too simple.',
  'auth/email-already-in-use': 'There is already a sign-in for that email. Type its password to carry on.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/credential-already-in-use': 'That email already has a sign-in here.',
  'auth/provider-already-linked': 'That kind of sign-in is already on this account.',
  'auth/user-mismatch': 'That is not the account you are signed in with.',
  'auth/operation-not-allowed': 'That is switched off for this site.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/invalid-verification-code': 'That code is not right. Use the newest one in your app.',
  'auth/requires-recent-login': 'For your safety, sign out, sign in again and then try this once more.',
  'permission-denied': 'That was not allowed.',
};
export function message(error: unknown): string {
  const code = (error as { code?: string }).code ?? '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return '';
  return MESSAGES[code] ?? (code ? `That did not work (${code}).` : (error as Error).message);
}

/** Runs a sign-in, asking for the authenticator code if the account has one. */
export async function withCode(attempt: Promise<UserCredential>): Promise<UserCredential> {
  try {
    return await attempt;
  } catch (error) {
    if ((error as { code?: string }).code !== 'auth/multi-factor-auth-required') throw error;
    const resolver = getMultiFactorResolver(auth, error as MultiFactorError);
    const code = field('Code from your authenticator app', { inputMode: 'numeric', autocomplete: 'one-time-code' });
    return new Promise((resolve, reject) => {
      form('Two-step sign-in', [code.row], 'Sign in', async () => {
        const assertion = TotpMultiFactorGenerator.assertionForSignIn(resolver.hints[0].uid, code.input.value.trim());
        resolve(await resolver.resolveSignIn(assertion));
      }, { onClose: () => reject(Object.assign(new Error(), { code: 'auth/popup-closed-by-user' })) });
    });
  }
}

export { browserPopupRedirectResolver };
export const withGoogle = () => withCode(signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver));
export const withPassword = (email: string, password: string) => withCode(signInWithEmailAndPassword(auth, email, password));

/** For someone joining: makes the sign-in, or uses it if the email already has one. */
export async function newPassword(email: string, password: string): Promise<UserCredential> {
  try {
    const made = await createUserWithEmailAndPassword(auth, email, password);
    sendEmailVerification(made.user).catch(console.error);
    return made;
  } catch (error) {
    if ((error as { code?: string }).code !== 'auth/email-already-in-use') throw error;
    return withPassword(email, password).catch(() => { throw error; });
  }
}

/** Removes a sign-in that has no account here, so it is not kept. */
export async function discard(user: User) {
  await deleteUser(user).catch(() => auth.signOut());
}
