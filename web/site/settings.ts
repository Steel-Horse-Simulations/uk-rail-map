// Your own account: light or dark, two-step sign-in, signing out and deleting.
import { deleteUser, onAuthStateChanged, type User } from 'firebase/auth';
import { getMember, removeMember, saveTheme, type Member, type Theme } from '../../src/accounts/data.ts';
import { button, complaint, el, show } from './account/dialog.ts';
import { auth, db, message } from './account/firebase.ts';
import { hasTwoStep, setUpTwoStep, turnOffTwoStep } from './account/two-step.ts';

const main = document.getElementById('settings')!;
const says = complaint();
let deleting = false;

function apply(theme: Theme) {
  localStorage.setItem('mode', theme);
  document.documentElement.dataset.mode = theme;
}
apply(localStorage.getItem('mode') === 'dark' ? 'dark' : 'light');

function askDelete(user: User, member: Member) {
  const asks = complaint();
  show('Delete your account?', [
    el('p', {}, 'Everything held about you is erased at once, and this cannot be undone. Your username stays reserved.'),
    asks.line,
    button('Delete for good', async () => {
      // Removing the sign-in needs a recent one, so check before erasing anything.
      if (Date.now() - Date.parse(user.metadata.lastSignInTime ?? '') > 5 * 60 * 1000) {
        throw Object.assign(new Error(), { code: 'auth/requires-recent-login' });
      }
      localStorage.removeItem('signedIn');
      deleting = true;
      await removeMember(db, member);
      await deleteUser(user);
      main.replaceChildren(el('p', {}, 'Your account has been erased.'));
      show('Account deleted', [el('p', {}, 'Your account has been erased.')]);
    }, asks, 'danger'),
  ]);
}

function draw(user: User, member: Member) {
  const theme = (value: Theme, label: string) => {
    const radio = el('input', { type: 'radio', name: 'theme', checked: document.documentElement.dataset.mode === value });
    radio.addEventListener('change', () => {
      apply(value);
      says.line.textContent = '';
      saveTheme(db, user.uid, value).catch((error) => { says.line.textContent = message(error); });
    });
    return el('label', { className: 'choice' }, radio, label);
  };
  const on = hasTwoStep(user);
  main.replaceChildren(
    el('h2', {}, member.username),
    el('p', { className: 'soft' }, user.email ?? ''),
    el('h2', {}, 'Light or dark'),
    theme('light', 'Light'),
    theme('dark', 'Dark'),
    el('h2', {}, 'Two-step sign-in'),
    el('p', {}, `Two-step sign-in is ${on ? 'on' : 'off'}.`),
    on
      ? button('Turn off two-step sign-in', async () => { await turnOffTwoStep(user); draw(user, member); }, says)
      : button('Set up two-step sign-in', () => setUpTwoStep(user, () => location.reload()), says),
    el('h2', {}, 'Account'),
    // The map then says that you have been signed out.
    button('Sign out', () => auth.signOut(), says),
    button('Delete my account', async () => askDelete(user, member), says, 'danger'),
    says.line,
    el('p', {}, el('a', { href: 'privacy' }, 'Privacy note')),
  );
}

onAuthStateChanged(auth, async (user) => {
  if (deleting) return;
  if (!user) return location.replace('./');
  try {
    const member = await getMember(db, user.uid);
    // The map sorts out an account that has gone.
    if (!member) return location.replace('./');
    localStorage.setItem('signedIn', '1');
    if (member.theme) apply(member.theme);
    draw(user, member);
  } catch (error) {
    main.replaceChildren(el('p', { className: 'error' }, message(error)));
  }
});
