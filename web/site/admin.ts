// The owner's page: invites, who has joined, and what has been published.
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  cancelInvite, createInvite, getMember, heldNames, isOwnerAccount, members, releaseName, removeMember,
  renameMember, reserveName, seen, unusedInvites, USERNAME, USERNAME_HELP, type Member,
} from '../../src/accounts/data.ts';
import { areaLabel } from '../../src/publish/areas.ts';
import { button, close, complaint, el, field, form, show } from './account/dialog.ts';
import { auth, db, message, withGoogle, withPassword, newPassword } from './account/firebase.ts';
import { chooseName } from './account/join.ts';
import { hasTwoStep, setUpTwoStep } from './account/two-step.ts';
import { readMode } from './memory.ts';
import { devGate } from './account/dev-gate.ts';

document.documentElement.dataset.mode = readMode();
await devGate();
const main = document.getElementById('admin')!;
const says = complaint();
const page = (...parts: (Node | string)[]) => main.replaceChildren(...parts, says.line);
const day = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const link = (token: string) => new URL(`./#invite=${token}`, location.href).href;
const checkName = (name: string) => { if (name && !USERNAME.test(name)) throw new Error(`A username is ${USERNAME_HELP}`); };
const signOut = () => button('Sign out', () => auth.signOut(), says);
const table = (head: string[], rows: (Node | string)[][], empty: string) => rows.length
  ? el('table', {}, el('tr', {}, ...head.map((h) => el('th', {}, h))), ...rows.map((r) => el('tr', {}, ...r.map((c) => el('td', {}, c)))))
  : el('p', { className: 'soft' }, empty);

async function copy(text: string) {
  await navigator.clipboard.writeText(text);
  says.line.textContent = 'Link copied.';
}

function signInPage() {
  const email = field('Email', { type: 'email', autocomplete: 'email', required: true });
  const password = field('Password', { type: 'password', autocomplete: 'current-password', required: true });
  const submit = el('button', { type: 'submit', className: 'go' }, 'Sign in');
  const own = el('form', { className: 'card' }, email.row, password.row, submit);
  own.addEventListener('submit', (e) => { e.preventDefault(); says.run(submit, () => withPassword(email.input.value, password.input.value)); });
  page(
    el('h2', {}, 'Sign in'),
    button('Continue with Google', withGoogle, says, 'go'),
    own,
    // Only of use the very first time, before anyone is the owner.
    button('First time here: make a sign-in with this email and password', () => newPassword(email.input.value, password.input.value), says, 'plain'),
  );
}

async function history(user: User): Promise<Node> {
  const response = await fetch('api/admin/history', { headers: { authorization: `Bearer ${await user.getIdToken()}` } });
  if (!response.ok) return el('p', { className: 'soft' }, 'The publish history is only there on the real website.');
  const list = await response.json() as { at: number; areas: string[] }[];
  return table(['When', 'What went live'], list.map((entry) => [
    new Date(entry.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }),
    entry.areas.map((id) => areaLabel(id)).join(', '),
  ]), 'Nothing has been published yet.');
}

function rename(who: Member) {
  const name = field('New username', { value: who.username, maxLength: 20 });
  form(`Rename ${who.username}`, [name.row], 'Rename', async () => {
    if (!USERNAME.test(name.input.value)) throw new Error(`A username is ${USERNAME_HELP}`);
    await renameMember(db, who, name.input.value);
    close();
    await tables(auth.currentUser!);
  });
}

function remove(who: Member, user: User) {
  const asks = complaint();
  show(`Remove ${who.username}?`, [
    el('p', {}, 'Their records are erased at once and they can no longer use the site as a member. The username stays reserved until you release it.'),
    asks.line,
    button('Remove', async () => {
      await removeMember(db, who);
      await tables(user);
      // Only Firebase's own console can delete someone else's sign-in.
      show(`${who.username} has been removed`, [
        el('p', {}, 'To erase their email address as well, open the Firebase console, go to Authentication, then Users, search for this ID and delete the account:'),
        el('p', {}, el('code', {}, who.uid)),
        el('a', { href: `https://console.firebase.google.com/project/${FIREBASE!.projectId}/authentication/users`, target: '_blank', rel: 'noreferrer' }, 'Open the list of sign-ins'),
      ]);
    }, asks, 'danger'),
    button('Keep', async () => close(), asks),
  ]);
}

async function tables(user: User) {
  const [invites, people, held, published] = await Promise.all([unusedInvites(db), members(db), heldNames(db), history(user)]);
  const note = field('Who is it for?', { maxLength: 100 });
  const sent = field('Username for them (optional)', { maxLength: 20, autocomplete: 'off' });
  sent.input.setAttribute('list', 'held');
  const make = el('button', { type: 'submit', className: 'go' }, 'Make link');
  const maker = el('form', { className: 'row' }, note.row, sent.row, make,
    el('datalist', { id: 'held' }, ...held.map((h) => el('option', { value: h.name }))));
  const wanted = field('Keep a username back', { maxLength: 20, autocomplete: 'off', required: true });
  const keep = el('button', { type: 'submit', className: 'go' }, 'Reserve');
  const keeper = el('form', { className: 'row' }, wanted.row, keep);
  keeper.addEventListener('submit', (e) => {
    e.preventDefault();
    says.run(keep, async () => {
      checkName(wanted.input.value);
      await reserveName(db, wanted.input.value);
      await tables(user);
    });
  });
  maker.addEventListener('submit', (e) => {
    e.preventDefault();
    says.run(make, async () => {
      checkName(sent.input.value);
      const made = link(await createInvite(db, note.input.value.trim(), sent.input.value || null));
      await tables(user);
      await copy(made).catch(() => { says.line.textContent = made; });
    });
  });
  page(
    el('h2', {}, 'Invite someone'),
    maker,
    el('h2', {}, 'Unused invites'),
    table(['For', 'Username', 'Runs out', '', ''], invites.map((i) => [
      i.note || '(no note)',
      i.username ?? 'Their choice',
      day(i.expiresAt),
      button('Copy link', () => copy(link(i.token)), says, 'plain'),
      button('Cancel', async () => { await cancelInvite(db, i.token); await tables(user); }, says, 'plain'),
    ]), 'None.'),
    el('h2', {}, 'Who has joined'),
    table(['Username', 'Joined', 'Last sign-in', '', ''], people.map((who) => [
      who.uid === user.uid ? `${who.username} (you)` : who.username,
      day(who.joinedAt),
      day(who.lastSeenAt),
      button('Rename', async () => rename(who), says, 'plain'),
      who.uid === user.uid ? '' : button('Remove', async () => remove(who, user), says, 'plain'),
    ]), 'Nobody yet.'),
    el('h2', {}, 'Reserved usernames'),
    keeper,
    table(['Username', 'Why', ''], held.map((h) => [
      h.name,
      h.from === 'owner' ? 'You reserved it' : 'Deleted account',
      button('Release', async () => { await releaseName(db, h.key); await tables(user); }, says, 'plain'),
    ]), 'None.'),
    el('h2', {}, 'Publish history'),
    published,
    signOut(),
  );
}

async function open(user: User | null): Promise<unknown> {
  says.line.textContent = '';
  if (!user) {
    signInPage();
    if (localStorage.getItem('signedIn')) says.line.textContent = 'You have been signed out.';
    return localStorage.removeItem('signedIn');
  }
  localStorage.setItem('signedIn', '1');
  if (!await isOwnerAccount(db, user.uid)) {
    return page(
      el('h2', {}, 'Not the owner'),
      el('p', {}, 'To make this account the owner, add it in the Firebase console: a document in the collection “owners” whose ID is'),
      el('p', {}, el('code', {}, user.uid)),
      button('I have added it', () => open(user), says, 'go'),
      signOut(),
    );
  }
  // The emulator on this computer cannot do authenticator apps.
  if (!EMULATOR) {
    if (!hasTwoStep(user)) {
      return page(
        el('h2', {}, 'Set up two-step sign-in'),
        el('p', {}, 'This page needs a code from an authenticator app as well as your sign-in.'),
        button('Set it up', () => setUpTwoStep(user, () => {
          show('Done', [el('p', {}, 'Now sign in again, with a code from the app.')]);
          void auth.signOut();
        }), says, 'go'),
        signOut(),
      );
    }
    const { signInSecondFactor } = await user.getIdTokenResult();
    if (!signInSecondFactor) return void await auth.signOut();
  }
  const me = await getMember(db, user.uid);
  if (!me) {
    page(el('p', {}, 'Last step: choose your own username.'), button('Choose it', async () => ask(), says, 'go'), signOut());
    return ask();
    function ask(): void { chooseName(user!, null, () => { close(); void open(user).catch(fail); }); }
  }
  seen(db, user.uid).catch(console.error);
  await tables(user);
}

const fail = (error: unknown) => { console.error(error); page(el('p', { className: 'error' }, message(error)), signOut()); };
onAuthStateChanged(auth, (user) => void open(user).catch(fail));
