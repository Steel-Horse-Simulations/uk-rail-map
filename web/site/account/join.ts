// Choosing a username and becoming a member.
import type { User, UserCredential } from 'firebase/auth';
import { invitedName, join, nameTaken, USERNAME, USERNAME_HELP } from '../../../src/accounts/data.ts';
import { rude } from '../../../src/accounts/profanity.ts';
import { button, complaint, el, field, form, show } from './dialog.ts';
import { db, newPassword, withGoogle } from './firebase.ts';

const privacy = () => el('p', {}, el('a', { href: 'privacy', target: '_blank' }, 'Privacy note'));

const NOT_ALLOWED = 'That username is not allowed. Try another.';

async function take(user: User, name: string, token: string | null) {
  // The name sent with the invite is theirs to use.
  const sent = token ? await invitedName(db, token) : null;
  if (sent?.toLowerCase() !== name.toLowerCase()) {
    if (token && rude(name)) throw new Error(NOT_ALLOWED);
    if (await nameTaken(db, name)) throw new Error('That username is taken.');
  }
  await join(db, user.uid, name, token);
}

/** For someone already signed in who still needs a username. */
export function chooseName(user: User, token: string | null, done: () => void, title = 'Choose a username') {
  const name = field('Username', { autocomplete: 'off', maxLength: 20 });
  form(title, [name.row, el('p', { className: 'soft' }, `${USERNAME_HELP} It cannot be changed later.`)], 'Join', async () => {
    if (!USERNAME.test(name.input.value)) throw new Error(`A username is ${USERNAME_HELP}`);
    await take(user, name.input.value, token);
    done();
  }, { after: [privacy()] });
}

/** What an invite link opens: username first, then how to sign in. */
export function invitation(token: string, sent: string | null, done: () => void) {
  const name = field('Choose a username', { autocomplete: 'off', maxLength: 20, value: sent ?? '' });
  const help = sent ? 'This name has been kept for you. You can change it now, but not later.' : `${USERNAME_HELP} It cannot be changed later.`;
  /** Why the typed name cannot be used, checked before anyone signs in. */
  const wrong = () => !USERNAME.test(name.input.value) ? `A username is ${USERNAME_HELP}`
    : name.input.value.toLowerCase() !== sent?.toLowerCase() && rude(name.input.value) ? NOT_ALLOWED : '';
  const says = complaint();
  const finish = async (signIn: () => Promise<UserCredential>) => {
    if (wrong()) throw new Error(wrong());
    const { user } = await signIn();
    try {
      await take(user, name.input.value, token);
    } catch (error) {
      const why = (error as Error).message;
      if (why !== 'That username is taken.' && why !== NOT_ALLOWED) throw error;
      // Signed in now, so only the name is left to sort out.
      chooseName(user, token, done, why === NOT_ALLOWED ? 'Choose another username' : 'That username is taken');
      return;
    }
    done();
  };
  const usePassword = () => {
    if (wrong()) { says.line.textContent = wrong(); return Promise.resolve(); }
    const email = field('Email', { type: 'email', autocomplete: 'email', required: true });
    const password = field('New password', { type: 'password', autocomplete: 'new-password', required: true });
    form('Join with email and password', [email.row, password.row], 'Join',
      () => finish(() => newPassword(email.input.value, password.input.value)));
    return Promise.resolve();
  };
  show('You have been invited', [
    name.row,
    el('p', { className: 'soft' }, help),
    says.line,
    button('Continue with Google', () => finish(withGoogle), says, 'go'),
    button('Use email and password', usePassword, says, 'go'),
    privacy(),
  ]);
}
