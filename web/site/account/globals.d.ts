// Filled in by scripts/build-web.mjs.

/** The public settings from the Firebase project, or null while there is none. */
declare const FIREBASE: { apiKey: string; authDomain: string; projectId: string; appId: string } | null;
/** True only in builds made for testing against the emulator on this computer. */
declare const EMULATOR: boolean;
