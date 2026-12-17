// How an account signs in: change the password or email, or swap Google for an email and password.
import {
  EmailAuthProvider, GoogleAuthProvider, linkWithCredential, reauthenticateWithCredential, reauthenticateWithPopup,
  sendEmailVerification, unlink, updatePassword, verifyBeforeUpdateEmail, type User,
} from 'firebase/auth';
import { button, close, el, field, form, show } from './dialog.ts';
import { browserPopupRedirectResolver, withCode } from './firebase.ts';

const has = (user: User, id: string) => user.providerData.some((p) => p.providerId === id);
const secret = (label: string, auto: 'current-password' | 'new-password') => field(label, { type: 'password', autocomplete: auto });

/** Proves it is really them: with the password if the account has one, otherwise through Google. Asks for the authenticator code too. */
async function again(user: User, password?: string) {
  if (password !== undefined) {
    // The email the password belongs to, which can differ from the account's main email.
    const email = user.providerData.find((p) => p.providerId === 'password')?.email ?? user.email!;
    await withCode(reauthenticateWithCredential(user, EmailAuthProvider.credential(email, password)));
  } else {
    await withCode(reauthenticateWithPopup(user, new GoogleAuthProvider(), browserPopupRedirectResolver));
  }
}

function checkNew(password: string, repeat: string) {
  if (password.length < 8) throw new Error('Use a password of at least 8 characters.');
  if (password !== repeat) throw new Error('The two passwords are not the same.');
}

/** The "How you sign in" part of the settings page. `redraw` is called after a change. */
export function signInMethods(user: User, redraw: () => void): Node[] {
  const google = has(user, 'google.com'), password = has(user, 'password');
  const how = [google && 'Google', password && 'Email and password'].filter(Boolean).join(' and ');
  const parts: Node[] = [
    el('h2', {}, 'How you sign in'),
    el('p', {}, `You sign in with: ${how || 'unknown'}.`),
    el('p', { className: 'soft' }, `Your email is ${user.email ?? 'not set'}${user.email && !user.emailVerified ? ' (not confirmed yet)' : ''}.`),
  ];
  const says = { line: el('p', { className: 'error', role: 'alert' }) };
  const open = (text: string, work: () => void, className = '') => {
    const node = el('button', { type: 'button', className }, text);
    node.addEventListener('click', work);
    return node;
  };

  if (!password) {
    parts.push(
      el('p', { className: 'soft' }, 'Add an email and password to this same account. Everything stays as it is, and you can then stop using Google.'),
      open('Add an email and password', () => {
        const email = field('Email', { type: 'email', autocomplete: 'username', inputMode: 'email', value: user.email ?? '' });
        const first = secret('New password (at least 8 characters)', 'new-password');
        const second = secret('New password again', 'new-password');
        form('Add an email and password', [
          el('p', {}, 'First Google asks you to confirm it is you. Then this email and password are added to your account.'),
          email.row, first.row, second.row,
        ], 'Continue', async () => {
          checkNew(first.input.value, second.input.value);
          await again(user);
          await linkWithCredential(user, EmailAuthProvider.credential(email.input.value.trim(), first.input.value));
          await sendEmailVerification(user).catch(console.error);
          close();
          redraw();
        });
      }),
    );
  } else {
    parts.push(
      open('Change password', () => {
        const current = secret('Current password', 'current-password');
        const first = secret('New password (at least 8 characters)', 'new-password');
        const second = secret('New password again', 'new-password');
        form('Change password', [current.row, first.row, second.row], 'Change password', async () => {
          checkNew(first.input.value, second.input.value);
          await again(user, current.input.value);
          await updatePassword(user, first.input.value);
          show('Password changed', [el('p', {}, 'Your password has been changed.')]);
        });
      }),
      open('Change email', () => {
        const email = field('New email', { type: 'email', autocomplete: 'email', inputMode: 'email' });
        const current = secret('Your password', 'current-password');
        form('Change email', [el('p', {}, 'We send a link to the new address. Your email changes when you open it.'), email.row, current.row], 'Send the link', async () => {
          await again(user, current.input.value);
          await verifyBeforeUpdateEmail(user, email.input.value.trim());
          show('Check your email', [el('p', {}, `We sent a link to ${email.input.value.trim()}. Open it to finish. Then sign in again with the new email.`)]);
        });
      }),
    );
    if (google) {
      parts.push(
        el('p', { className: 'soft' }, 'You can now stop using Google. Typing your password here proves it works first, so you cannot be locked out.'),
        open('Stop using Google sign-in', () => {
          const current = secret('Your email password', 'current-password');
          form('Stop using Google sign-in', [
            el('p', {}, 'After this you sign in only with your email and password. Your account, badges and settings stay exactly as they are.'),
            current.row,
          ], 'Remove Google', async () => {
            await again(user, current.input.value);
            await unlink(user, 'google.com');
            close();
            redraw();
          });
        }, 'danger'),
      );
    }
  }
  return [...parts, says.line];
}
