// Checks that the database rules keep the site invite-only. Needs Firebase's
// emulator, which needs Java: see `npm run test:rules`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, beforeEach, describe, it } from 'node:test';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch, type Firestore } from 'firebase/firestore/lite';
import * as data from '../../src/accounts/data.ts';
import { PROFANITY } from '../../src/accounts/profanity.ts';

const PROJECT = 'demo-rail-map';
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8185').split(':');
const apps: FirebaseApp[] = [];

/** A database as seen by one person: nobody, someone signed in, or with the authenticator code. */
function as(uid: string | null, secondFactor = false): Firestore {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'test' }, `app${apps.length}`);
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, host, Number(port), uid === null ? {} : {
    mockUserToken: { sub: uid, firebase: { sign_in_provider: 'password', ...(secondFactor && { sign_in_second_factor: 'totp' }) } },
  });
  return db;
}
/** Skips the rules, for setting things up. */
function admin(): Firestore {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'test' }, `app${apps.length}`);
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, host, Number(port), { mockUserToken: 'owner' });
  return db;
}

const refused = (work: Promise<unknown>) => assert.rejects(work, { code: 'permission-denied' });
const boss = () => as('boss', true);

async function invited(uid: string, name: string) {
  const token = await data.createInvite(boss(), `for ${name}`);
  await data.join(as(uid), uid, name, token);
  return token;
}

describe('account rules', () => {
  beforeEach(async () => {
    await fetch(`http://${host}:${port}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
    await setDoc(doc(admin(), 'owners', 'boss'), {});
  });
  after(async () => { await Promise.all(apps.map(deleteApp)); });

  it('lets someone with an invite join, once', async () => {
    const token = await data.createInvite(boss(), 'Alex');
    assert.equal(await data.inviteState(as(null), token), 'ok');
    await data.join(as('alex'), 'alex', 'Alex_1', token);
    assert.equal((await data.getMember(as('alex'), 'alex'))?.username, 'Alex_1');
    assert.equal(await data.inviteState(as(null), token), 'used');
    await refused(data.join(as('sam'), 'sam', 'Sam', token));
  });

  it('refuses anyone without a good invite', async () => {
    await refused(data.join(as('eve'), 'eve', 'Eve', null));
    await refused(setDoc(doc(as('eve'), 'users', 'eve'), {
      username: 'Eve', usernameKey: 'eve', joinedAt: serverTimestamp(), lastSeenAt: serverTimestamp(), invite: 'made-up-token-made-up-token',
    }));
    await refused(setDoc(doc(as('eve'), 'usernames', 'eve'), { uid: 'eve' }));
    await refused(data.join(as(null), 'eve', 'Eve', null));
    await setDoc(doc(admin(), 'invites', 'old-old-old-old-old-old'), { createdAt: Timestamp.now(), expiresAt: Timestamp.fromMillis(Date.now() - 1000), usedBy: null, usedAt: null });
    assert.equal(await data.inviteState(as(null), 'old-old-old-old-old-old'), 'expired');
    await refused(data.join(as('eve'), 'eve', 'Eve', 'old-old-old-old-old-old'));
  });

  it('will not let an invite be spent without joining, or a join leave the invite unspent', async () => {
    const token = await data.createInvite(boss(), 'Alex');
    await refused(updateDoc(doc(as('eve'), 'invites', token), { usedBy: 'eve', usedAt: serverTimestamp() }));
    const db = as('eve');
    const half = writeBatch(db);
    half.set(doc(db, 'users', 'eve'), { username: 'Eve', usernameKey: 'eve', joinedAt: serverTimestamp(), lastSeenAt: serverTimestamp(), invite: token });
    half.set(doc(db, 'usernames', 'eve'), { uid: 'eve' });
    await refused(half.commit());
  });

  it('keeps usernames unique whatever the capitals, and in a sensible shape', async () => {
    await invited('alex', 'Alex');
    const token = await data.createInvite(boss(), 'Other');
    await refused(data.join(as('sam'), 'sam', 'ALEX', token));
    await refused(data.join(as('sam'), 'sam', 'a b', token));
    await refused(data.join(as('sam'), 'sam', 'ab', token));
    await data.join(as('sam'), 'sam', 'Sam', token);
  });

  it('will not let a member take a second name or another invite', async () => {
    await invited('alex', 'Alex');
    await refused(setDoc(doc(as('alex'), 'usernames', 'second'), { uid: 'alex' }));
    const token = await data.createInvite(boss(), 'Spare');
    await refused(updateDoc(doc(as('alex'), 'invites', token), { usedBy: 'alex', usedAt: serverTimestamp() }));
    await refused(updateDoc(doc(as('alex'), 'users', 'alex'), { username: 'Boss', usernameKey: 'boss' }));
    await data.seen(as('alex'), 'alex');
  });

  it('keeps members out of each other and out of the admin lists', async () => {
    const token = await invited('alex', 'Alex');
    await invited('sam', 'Sam');
    await refused(data.getMember(as('sam'), 'alex'));
    await refused(data.members(as('sam')));
    await refused(data.unusedInvites(as('sam')));
    await refused(data.heldNames(as('sam')));
    await refused(data.createInvite(as('sam'), 'friend'));
    await refused(getDocs(collection(as(null), 'invites')));
    await refused(getDoc(doc(as('alex'), 'inviteNotes', token)));
    await refused(data.removeMember(as('sam'), (await data.getMember(boss(), 'alex'))!));
    await refused(setDoc(doc(as('sam'), 'owners', 'sam'), {}));
  });

  it('gives the owner nothing extra until the authenticator code has been used', async () => {
    await refused(data.createInvite(as('boss'), 'x'));
    await refused(data.members(as('boss')));
    await refused(getDoc(doc(as('boss'), 'ownerCheck', 'x')));
    assert.equal((await getDoc(doc(boss(), 'ownerCheck', 'x'))).exists(), false);
    // The authenticator alone is not enough either.
    await refused(data.members(as('eve', true)));
    await data.join(as('boss'), 'boss', 'Owner', null);
  });

  it('will not make an invite that lasts longer than 7 days', async () => {
    await refused(setDoc(doc(boss(), 'invites', 'long-long-long-long-long'), {
      createdAt: serverTimestamp(), expiresAt: Timestamp.fromMillis(Date.now() + 30 * 24 * 3600 * 1000), usedBy: null, usedAt: null,
    }));
  });

  it('erases a deleted account and keeps the name until it is released', async () => {
    const token = await invited('alex', 'Alex');
    await data.removeMember(as('alex'), (await data.getMember(as('alex'), 'alex'))!);
    assert.deepEqual(await data.members(boss()), []);
    assert.equal(await data.inviteState(as(null), token), 'missing');
    assert.equal((await getDoc(doc(admin(), 'inviteNotes', token))).exists(), false);
    assert.deepEqual(await data.heldNames(boss()), [{ key: 'alex', name: 'alex', from: 'deleted' }]);
    const next = await data.createInvite(boss(), 'Sam');
    await refused(data.join(as('sam'), 'sam', 'Alex', next));
    await data.releaseName(boss(), 'alex');
    await data.join(as('sam'), 'sam', 'Alex', next);
  });

  it('lets the owner remove and rename people, and cancel invites', async () => {
    await invited('alex', 'Alex');
    await invited('sam', 'Sam');
    const open = await data.createInvite(boss(), 'Jo');
    assert.deepEqual((await data.unusedInvites(boss())).map((i) => i.note), ['Jo']);
    await data.cancelInvite(boss(), open);
    assert.deepEqual(await data.unusedInvites(boss()), []);
    const [alex, sam] = await data.members(boss());
    await assert.rejects(data.renameMember(boss(), alex, 'sam'), /taken/);
    await data.renameMember(boss(), alex, 'Alexa');
    assert.equal((await data.getMember(as('alex'), 'alex'))?.username, 'Alexa');
    await data.removeMember(boss(), sam);
    assert.deepEqual((await data.members(boss())).map((m) => m.username), ['Alexa']);
    assert.deepEqual((await data.heldNames(boss())).map((h) => h.key), ['sam']);
  });

  it('filters rude names in the rules as well as on the page', async () => {
    assert.ok(readFileSync('firestore.rules', 'utf8').includes(`name.matches('${PROFANITY}')`));
    const token = await data.createInvite(boss(), 'x');
    for (const name of ['shit', 'Sh1t_head', 'xx_F_U_C_K', 'b0ll0cks']) await refused(data.join(as('eve'), 'eve', name, token));
    await data.join(as('eve'), 'eve', 'Arsenal_Fan', token);
  });

  it('keeps a reserved name for the invite it was sent with', async () => {
    await data.reserveName(boss(), 'Driver_Jo');
    await assert.rejects(data.reserveName(boss(), 'driver_jo'), /reserved/);
    const other = await data.createInvite(boss(), 'Other');
    await refused(data.join(as('eve'), 'eve', 'Driver_Jo', other));
    const token = await data.createInvite(boss(), 'Jo', 'Driver_Jo');
    await assert.rejects(data.createInvite(boss(), 'Again', 'driver_jo'), /Another unused invite/);
    assert.equal(await data.invitedName(as(null), token), 'Driver_Jo');
    await refused(data.join(as('eve'), 'eve', 'Driver_Jo', other));
    await data.join(as('jo'), 'jo', 'Driver_Jo', token);
    assert.equal((await data.getMember(as('jo'), 'jo'))?.username, 'Driver_Jo');
    await assert.rejects(data.createInvite(boss(), 'Again', 'Driver_Jo'), /taken/);
  });

  it('lets the owner send any name, and the person choose another', async () => {
    const rudeOne = await data.createInvite(boss(), 'Chris', 'Cockfosters');
    await data.join(as('chris'), 'chris', 'Cockfosters', rudeOne);
    const token = await data.createInvite(boss(), 'Sam', 'Kept_Back');
    await data.join(as('sam'), 'sam', 'Sam', token);
    assert.deepEqual(await data.heldNames(boss()), [{ key: 'kept_back', name: 'Kept_Back', from: 'owner' }]);
  });

  it('saves light or dark, and nothing else, on your own account', async () => {
    await invited('alex', 'Alex');
    await invited('sam', 'Sam');
    await data.saveTheme(as('alex'), 'alex', 'dark');
    assert.equal((await data.getMember(as('alex'), 'alex'))?.theme, 'dark');
    await refused(data.saveTheme(as('sam'), 'alex', 'light'));
    await refused(updateDoc(doc(as('alex'), 'users', 'alex'), { theme: 'purple' }));
  });

  it('saves which map switches start on, only the known ones, only on your own account', async () => {
    await invited('alex', 'Alex');
    await invited('sam', 'Sam');
    await data.saveOpening(as('alex'), 'alex', { heritage: true, tram: false });
    assert.deepEqual((await data.getMember(as('alex'), 'alex'))?.opening, { heritage: true, tram: false });
    await refused(data.saveOpening(as('sam'), 'alex', { heritage: true }));
    await refused(updateDoc(doc(as('alex'), 'users', 'alex'), { opening: { streets: true } }));
    await refused(updateDoc(doc(as('alex'), 'users', 'alex'), { opening: { heritage: 'yes' } }));
    await refused(updateDoc(doc(as('alex'), 'users', 'alex'), { opening: 'all' }));
  });

  it('saves miles or kilometres, nothing else, only on your own account', async () => {
    await invited('alex', 'Alex');
    await invited('sam', 'Sam');
    await data.saveUnits(as('alex'), 'alex', 'km');
    assert.equal((await data.getMember(as('alex'), 'alex'))?.units, 'km');
    await data.saveUnits(as('alex'), 'alex', 'miles');
    assert.equal((await data.getMember(as('alex'), 'alex'))?.units, 'miles');
    await refused(data.saveUnits(as('sam'), 'alex', 'km'));
    await refused(updateDoc(doc(as('alex'), 'users', 'alex'), { units: 'furlongs' }));
    await refused(updateDoc(doc(as('alex'), 'users', 'alex'), { units: 5 }));
  });
});
