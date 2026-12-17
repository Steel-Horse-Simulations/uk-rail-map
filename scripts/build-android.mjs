// Builds the Android apps and copies them to release/android:
//   node scripts/build-android.mjs [live|dev|both] [debug]
// Needs the JDK and Android SDK in %USERPROFILE%\android-tools, and the signing key in
// %APPDATA%\Rail Map\android-signing (neither is in the repository).
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const which = process.argv.find((a) => ['live', 'dev', 'both'].includes(a)) ?? 'both';
const type = process.argv.includes('debug') ? 'Debug' : 'Release';
const tools = join(process.env.USERPROFILE, 'android-tools');
if (type === 'Release' && !existsSync(join(process.env.APPDATA, 'Rail Map', 'android-signing', 'keystore.properties'))) {
  throw new Error('The signing key is missing, so a release app cannot be signed.');
}
const flavours = which === 'both' ? ['Live', 'Dev'] : [which === 'live' ? 'Live' : 'Dev'];
const result = spawnSync(join(process.cwd(), 'android', 'gradlew.bat'), [...flavours.map((f) => `assemble${f}${type}`), '--console=plain'], {
  cwd: 'android', stdio: 'inherit', shell: true,
  env: { ...process.env, JAVA_HOME: join(tools, 'jdk21'), ANDROID_HOME: join(tools, 'sdk') },
});
if (result.status !== 0) process.exit(result.status ?? 1);
mkdirSync('release/android', { recursive: true });
for (const f of flavours) {
  const dir = `android/app/build/outputs/apk/${f.toLowerCase()}/${type.toLowerCase()}`;
  const name = `app-${f.toLowerCase()}-${type.toLowerCase()}${type === 'Release' ? '' : ''}.apk`;
  const found = [name, name.replace('-release', '-release-unsigned')].map((n) => join(dir, n)).find(existsSync);
  if (!found) throw new Error(`No app found in ${dir}`);
  const target = `release/android/rail-map${f === 'Dev' ? '-dev' : ''}${type === 'Debug' ? '-debug' : ''}.apk`;
  cpSync(found, target);
  console.log('Built', target);
}
