// The one switch on the privacy page: whether light or dark is remembered.
import { remembersMode, setRemembersMode } from './memory.ts';

const box = document.getElementById('remember') as HTMLInputElement | null;
if (box) {
  box.checked = remembersMode();
  box.addEventListener('change', () => setRemembersMode(box.checked));
}
