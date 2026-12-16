// Whether the site may remember light or dark. A visitor can switch this off on the privacy page;
// the choice itself is kept in this browser (it is the one thing stored so that "don't store" holds).
export type Theme = 'light' | 'dark';

const FLAG = 'rememberMode';

export const remembersMode = (): boolean => localStorage.getItem(FLAG) !== '0';

/** The saved choice, or light if nothing is saved or remembering is off (a saved choice is then wiped). */
export function readMode(): Theme {
  if (!remembersMode()) {
    localStorage.removeItem('mode');
    return 'light';
  }
  return localStorage.getItem('mode') === 'dark' ? 'dark' : 'light';
}

export function storeMode(mode: Theme): void {
  if (remembersMode()) localStorage.setItem('mode', mode);
}

export function setRemembersMode(on: boolean): void {
  if (on) localStorage.removeItem(FLAG);
  else {
    localStorage.setItem(FLAG, '0');
    localStorage.removeItem('mode');
  }
}
