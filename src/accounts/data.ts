// Everything the website reads and writes about accounts. firestore.rules decides
// what is allowed; these only have to ask in the shape the rules expect.
import type { Opening } from '../map/layers.ts';
import {
  collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc,
  where, writeBatch, type Firestore,
} from 'firebase/firestore/lite';

export const USERNAME = /^[A-Za-z0-9_]{3,20}$/;
export const USERNAME_HELP = '3 to 20 letters, numbers or underscores.';
export const INVITE_DAYS = 7;

export type Theme = 'light' | 'dark';
export interface Member { uid: string; username: string; usernameKey: string; joinedAt: Date; lastSeenAt: Date; invite: string | null; theme?: Theme; opening?: Opening; units?: Units }
export interface Invite { token: string; note: string; username: string | null; expiresAt: Date }
/** A name kept back: one the owner reserved, or one left by a deleted account. */
export interface Held { key: string; name: string; from: 'owner' | 'deleted' }
export type InviteState = 'ok' | 'used' | 'expired' | 'missing';

const member = (uid: string, data: Record<string, unknown>): Member => ({
  uid,
  username: data.username as string,
  usernameKey: data.usernameKey as string,
  joinedAt: (data.joinedAt as Timestamp).toDate(),
  lastSeenAt: (data.lastSeenAt as Timestamp).toDate(),
  invite: data.invite as string | null,
  theme: data.theme as Theme | undefined,
  opening: data.opening as Opening | undefined,
  units: data.units === 'km' || data.units === 'miles' ? data.units : undefined,
});

export async function getMember(db: Firestore, uid: string): Promise<Member | null> {
  const found = await getDoc(doc(db, 'users', uid));
  return found.exists() ? member(uid, found.data()) : null;
}

export const isOwnerAccount = async (db: Firestore, uid: string) => (await getDoc(doc(db, 'owners', uid))).exists();

export async function inviteState(db: Firestore, token: string): Promise<InviteState> {
  if (!/^[A-Za-z0-9_-]{20,}$/.test(token)) return 'missing';
  const found = await getDoc(doc(db, 'invites', token));
  if (!found.exists()) return 'missing';
  if (found.data().usedBy !== null) return 'used';
  return (found.data().expiresAt as Timestamp).toMillis() > Date.now() ? 'ok' : 'expired';
}

/** The username the owner sent with an invite, if any. */
export async function invitedName(db: Firestore, token: string): Promise<string | null> {
  return ((await getDoc(doc(db, 'invites', token))).data()?.username as string | undefined) ?? null;
}

/** Whether someone has the name, or it is being kept back. */
export const nameTaken = async (db: Firestore, username: string) =>
  (await getDoc(doc(db, 'usernames', username.toLowerCase()))).exists();

/** Creates the account, takes the name and uses up the invite, all or nothing. Only the owner needs no invite. */
export async function join(db: Firestore, uid: string, username: string, token: string | null) {
  const usernameKey = username.toLowerCase();
  const batch = writeBatch(db);
  batch.set(doc(db, 'users', uid), { username, usernameKey, joinedAt: serverTimestamp(), lastSeenAt: serverTimestamp(), invite: token });
  batch.set(doc(db, 'usernames', usernameKey), { uid });
  if (token) batch.update(doc(db, 'invites', token), { usedBy: uid, usedAt: serverTimestamp() });
  await batch.commit();
}

export const seen = (db: Firestore, uid: string) => updateDoc(doc(db, 'users', uid), { lastSeenAt: serverTimestamp() });

export const saveTheme = (db: Firestore, uid: string, theme: Theme) => updateDoc(doc(db, 'users', uid), { theme });

/** Which map switches start on when the map is opened (the settings page). */
/** How the profile shows distance. Distance is always stored in miles. */
export type Units = 'miles' | 'km';
export const saveUnits = (db: Firestore, uid: string, units: Units) => updateDoc(doc(db, 'users', uid), { units });
export const saveOpening = (db: Firestore, uid: string, opening: Opening) => updateDoc(doc(db, 'users', uid), { opening });

/** Erases an account. The username stays reserved until the owner releases it. */
export async function removeMember(db: Firestore, who: Member) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', who.uid));
  batch.set(doc(db, 'usernames', who.usernameKey), { uid: null, heldSince: serverTimestamp() });
  if (who.invite) {
    // The invite may already be gone, and deleting nothing is refused for members.
    if ((await getDoc(doc(db, 'invites', who.invite))).exists()) {
      batch.delete(doc(db, 'invites', who.invite));
      batch.delete(doc(db, 'inviteNotes', who.invite));
    }
  }
  await batch.commit();
}

// ---- the owner's admin page ----

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_');
}

const reservation = (username: string) => ({ uid: null, heldSince: serverTimestamp(), name: username });

/** Keeps a name back so only an invite from the owner can give it out. */
export async function reserveName(db: Firestore, username: string) {
  if (await nameTaken(db, username)) throw new Error('That username is taken or already reserved.');
  await setDoc(doc(db, 'usernames', username.toLowerCase()), reservation(username));
}

/** Makes a link that works once, for one person, within 7 days, perhaps with a username for them. */
export async function createInvite(db: Firestore, note: string, username: string | null = null): Promise<string> {
  const token = newToken();
  const batch = writeBatch(db);
  let name: { username: string; nameKey: string } | undefined;
  if (username) {
    const nameKey = username.toLowerCase();
    name = { username, nameKey };
    const held = await getDoc(doc(db, 'usernames', nameKey));
    if (held.exists() && held.data().uid !== null) throw new Error('That username is taken.');
    if ((await unusedInvites(db)).some((i) => i.username?.toLowerCase() === nameKey)) {
      throw new Error('Another unused invite already has that username.');
    }
    if (!held.exists()) batch.set(doc(db, 'usernames', nameKey), reservation(username));
  }
  batch.set(doc(db, 'invites', token), {
    ...name,
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + INVITE_DAYS * 24 * 3600 * 1000),
    usedBy: null,
    usedAt: null,
  });
  batch.set(doc(db, 'inviteNotes', token), { note });
  await batch.commit();
  return token;
}

export async function cancelInvite(db: Firestore, token: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'invites', token));
  batch.delete(doc(db, 'inviteNotes', token));
  await batch.commit();
}

/** Invites nobody has used and that have not run out, soonest to expire first. */
export async function unusedInvites(db: Firestore): Promise<Invite[]> {
  const found = await getDocs(query(collection(db, 'invites'), where('usedBy', '==', null)));
  const open = found.docs
    .map((d) => ({ token: d.id, username: (d.data().username as string | undefined) ?? null, expiresAt: (d.data().expiresAt as Timestamp).toDate() }))
    .filter((i) => i.expiresAt.getTime() > Date.now())
    .sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime());
  return Promise.all(open.map(async (i) => ({ ...i, note: (await getDoc(doc(db, 'inviteNotes', i.token))).data()?.note ?? '' })));
}

export async function members(db: Firestore): Promise<Member[]> {
  const found = await getDocs(collection(db, 'users'));
  return found.docs.map((d) => member(d.id, d.data())).sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime());
}

export async function heldNames(db: Firestore): Promise<Held[]> {
  const found = await getDocs(query(collection(db, 'usernames'), where('uid', '==', null)));
  return found.docs
    .map((d): Held => ({ key: d.id, name: (d.data().name as string | undefined) ?? d.id, from: d.data().name ? 'owner' : 'deleted' }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

export async function releaseName(db: Firestore, name: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'usernames', name));
  await batch.commit();
}

export async function renameMember(db: Firestore, who: Member, username: string) {
  const usernameKey = username.toLowerCase();
  if (usernameKey === who.usernameKey) return void await setDoc(doc(db, 'users', who.uid), { username }, { merge: true });
  // A reserved name is the owner's to give.
  const held = await getDoc(doc(db, 'usernames', usernameKey));
  if (held.exists() && held.data().uid !== null) throw new Error('That username is taken.');
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', who.uid), { username, usernameKey });
  batch.set(doc(db, 'usernames', usernameKey), { uid: who.uid });
  batch.delete(doc(db, 'usernames', who.usernameKey));
  await batch.commit();
}
