// The owner's dev app (SHS Rail Map - Dev, see android/) shows nothing until the owner has signed in.
// This is a courtesy lock on the page: the real protection of anything private is the database rules.
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { isOwnerAccount } from '../../../src/accounts/data.ts';
import { close, el, field, form } from './dialog.ts';
import { auth, db, withPassword } from './firebase.ts';

const KEY = 'railmap-dev-owner';

export const isDevApp = () => navigator.userAgent.includes('RailMapDev');

/** Once the owner has passed, the app opens without a signal; it is checked again whenever there is one. */
async function allowed(user: User): Promise<boolean> {
  if (localStorage.getItem(KEY) === user.uid) {
    isOwnerAccount(db, user.uid).then((ok) => {
      if (ok) return;
      localStorage.removeItem(KEY);
      return signOut(auth).then(() => location.reload());
    }).catch(() => { /* no signal: stay as it was */ });
    return true;
  }
  try {
    const ok = await isOwnerAccount(db, user.uid);
    if (ok) localStorage.setItem(KEY, user.uid);
    return ok;
  } catch {
    return false;
  }
}

/** Does nothing in the real app and on the website; in the dev app it holds the page back until the owner signs in. */
export async function devGate(): Promise<void> {
  if (!isDevApp()) return;
  const cover = el('div', { style: 'position:fixed;inset:0;z-index:2147483000;background:#1b2028' });
  document.body.append(cover);
  const user = await new Promise<User | null>((resolve) => {
    const off = onAuthStateChanged(auth, (u) => { off(); resolve(u); });
  });
  if (user && await allowed(user)) return cover.remove();
  await new Promise<void>((resolve) => {
    const ask = () => {
      const email = field('Email', { type: 'email', autocomplete: 'username', inputMode: 'email' });
      const password = field('Password', { type: 'password', autocomplete: 'current-password' });
      form('SHS Rail Map - Dev: owner only', [el('p', {}, 'This app is only for the owner. Sign in with your owner account.'), email.row, password.row], 'Sign in', async () => {
        const { user: signedIn } = await withPassword(email.input.value.trim(), password.input.value);
        if (!await isOwnerAccount(db, signedIn.uid)) {
          await signOut(auth);
          throw new Error('That account is not the owner.');
        }
        localStorage.setItem(KEY, signedIn.uid);
        close();
        cover.remove();
        resolve();
      }, { onClose: () => { if (cover.isConnected) ask(); } });
    };
    ask();
  });
}
