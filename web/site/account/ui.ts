// The Sign in button on the map, and everything behind it.
import { onAuthStateChanged, sendPasswordResetEmail, type User, type UserCredential } from 'firebase/auth';
import { getMember, invitedName, inviteState, isOwnerAccount, saveTheme, seen, type Member, type Theme } from '../../../src/accounts/data.ts';
import { button, close, complaint, el, field, form, show } from './dialog.ts';
import { auth, db, discard, message, withGoogle, withPassword } from './firebase.ts';
import { invitation } from './join.ts';
import type { Opening } from '../../../src/map/layers.ts';

/** `theme` shows light or dark; the returned function remembers a new choice on the account. */
export function accounts(corner: HTMLButtonElement, theme: (chosen: Theme) => void, opening: (chosen: Opening) => void) {
  let member: Member | null = null;
  const draw = () => {
    corner.textContent = member?.username ?? 'Sign in';
    // The way to your profile, shown only once signed in.
    const link = document.getElementById('profile');
    if (link) link.hidden = !member;
  };

  function signedOut(why: string) {
    localStorage.removeItem('signedIn');
    show('Signed out', [el('p', {}, why)]);
  }

  // `signedIn` is kept so that being signed out, however it happened, can be said.
  async function refresh(user: User | null) {
    member = user ? await getMember(db, user.uid) : null;
    draw();
    const was = localStorage.getItem('signedIn');
    if (member) {
      localStorage.setItem('signedIn', '1');
      if (member.theme) theme(member.theme);
      if (member.opening) opening(member.opening);
    } else if (was && !user) {
      signedOut('You have been signed out.');
    } else if (was && user && !await isOwnerAccount(db, user.uid)) {
      signedOut('This account has been removed, and you have been signed out.');
      await discard(user);
    }
  }
  const joined = () => void refresh(auth.currentUser).then(() => show('Welcome', [
    el('p', {}, `You are signed in as ${member?.username}.`),
  ]));

  /** After signing in: members carry on, and a sign-in with no account here is not kept. */
  async function arrive({ user }: UserCredential) {
    await refresh(user);
    if (member) {
      seen(db, user.uid).catch(console.error);
      close();
    } else if (await isOwnerAccount(db, user.uid)) {
      location.assign('admin');
    } else {
      await discard(user);
      show('No account yet', [el('p', {}, 'Accounts are by invitation. Ask for an invite link, then open it.')]);
    }
  }

  function signIn() {
    const email = field('Email', { type: 'email', autocomplete: 'email', required: true });
    const password = field('Password', { type: 'password', autocomplete: 'current-password', required: true });
    const google = complaint();
    const reset = complaint();
    form('Sign in', [email.row, password.row], 'Sign in',
      async () => arrive(await withPassword(email.input.value, password.input.value)), {
        before: [button('Continue with Google', async () => arrive(await withGoogle()), google, 'go'), google.line, el('p', { className: 'or' }, 'or')],
        after: [
          button('Forgot password?', async () => {
            if (!email.input.value) throw new Error('Type your email above first.');
            await sendPasswordResetEmail(auth, email.input.value);
            reset.line.textContent = 'If that email has a password, a link to change it is on its way.';
          }, reset, 'plain'),
          reset.line,
          el('p', { className: 'soft' }, 'Accounts are by invitation.'),
        ],
      });
  }

  corner.addEventListener('click', () => {
    if (member) location.assign('settings');
    else signIn();
  });

  // An invite link ends in #invite=…, which browsers do not send to any server.
  async function openInvite() {
    const token = /^#invite=([\w-]+)$/.exec(location.hash)?.[1];
    if (!token) return;
    await auth.authStateReady();
    history.replaceState(null, '', location.pathname);
    await refresh(auth.currentUser);
    if (member) return show('Already a member', [el('p', {}, `You are signed in as ${member.username}. Sign out first to use an invite.`)]);
    const state = await inviteState(db, token);
    if (state === 'ok') return invitation(token, await invitedName(db, token), joined);
    const why = { used: 'This invite has already been used.', expired: 'This invite has run out. Ask for a new one.', missing: 'This invite link does not work.' };
    show('Invite link', [el('p', {}, why[state])]);
  }

  const check = (user: User | null) => refresh(user).catch((error) => console.error(message(error)));
  let visited = false;
  onAuthStateChanged(auth, async (user) => {
    await check(user);
    if (member && !visited) seen(db, user!.uid).catch(console.error);
    visited = true;
  });
  // An account can be removed while the page sits open.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && member) void check(auth.currentUser);
  });
  draw();
  corner.hidden = false;
  addEventListener('hashchange', () => void openInvite());
  void openInvite().catch((error) => show('Invite link', [el('p', {}, message(error))]));

  return (chosen: Theme) => {
    if (member) saveTheme(db, member.uid, chosen).catch(console.error);
  };
}
