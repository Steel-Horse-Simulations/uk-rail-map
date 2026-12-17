// The Android app: a shell that opens the website, which saves itself for offline use.
// The dev app (src/dev, see android/app/build.gradle) has its own copy of this file
// pointing at the test copy of the site. No secrets belong in this file.
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.steelhorsesimulations.railmap',
  appName: 'SHS Rail Map',
  webDir: 'android-www',
  server: { url: 'https://steelhorsesimulations.app', androidScheme: 'https' },
  android: { appendUserAgent: 'RailMapApp' },
};

export default config;
