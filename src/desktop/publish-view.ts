// The publishing screens: the list of changes down the side, and the countdown.
import type { Change, Waiting } from './publish.ts';
import type { Bridge } from './preload.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const message = (error: unknown) => (error as Error).message.replace(/^Error invoking.*?Error: /, '');

export function publishing(bridge: Bridge, flyTo: (at: [number, number]) => void) {
  const list = $('publish-list');
  const note = $('publish-note');
  const send = $<HTMLButtonElement>('publish-send');
  const ticked = () => [...list.querySelectorAll<HTMLInputElement>('input:checked')].map((b) => b.value);

  const show = (open: boolean) => { $('publish').hidden = !open; $('panel').hidden = open; };

  function row(change: Change) {
    const box = el('input', { type: 'checkbox', value: change.id });
    box.addEventListener('change', () => { send.disabled = !ticked().length; });
    const items = el('ul', {}, ...change.items.map((item) => {
      const button = el('button', { type: 'button', textContent: item.text });
      button.addEventListener('click', () => flyTo(item.at));
      return el('li', {}, button);
    }));
    return el('div', { className: 'area' }, box,
      el('details', {}, el('summary', {}, el('b', { textContent: change.label }), el('small', { textContent: change.summary })), items));
  }

  async function open() {
    show(true);
    list.replaceChildren();
    send.disabled = true;
    note.textContent = 'Comparing your map with the website. This takes a few seconds.';
    try {
      const { changes, first, waiting } = await bridge.publishCheck();
      countdown(waiting);
      list.replaceChildren(...changes.map(row));
      note.textContent = !changes.length ? 'Nothing new to publish.'
        : first ? 'Nothing is on the website yet. Areas you leave unticked will have no railways until you publish them.'
        : 'Unticked areas are kept for next time.';
    } catch (error) {
      note.textContent = message(error);
    }
  }

  send.addEventListener('click', async () => {
    const ids = ticked();
    send.disabled = true;
    try {
      countdown(await bridge.publishSend(ids));
      show(false);
    } catch (error) {
      note.textContent = message(error);
      send.disabled = false;
    }
  });
  bridge.onPublishProgress((text) => { note.textContent = text; });
  $('publish-open').addEventListener('click', () => void open());
  $('publish-close').addEventListener('click', () => show(false));
  $('publish-all').addEventListener('click', () => {
    const boxes = [...list.querySelectorAll<HTMLInputElement>('input')];
    const tick = boxes.some((b) => !b.checked);
    for (const box of boxes) box.checked = tick;
    send.disabled = !tick || !boxes.length;
  });

  // ---- the countdown ----
  const box = $('waiting');
  let waiting: Waiting = { goLive: null, pausedMs: null, areas: [] };
  // Which list of ticks is open, if any.
  let choosing: 'cancel' | 'now' | null = null;
  let problem = '';

  const clock = (ms: number) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const time = () => (waiting.pausedMs !== null ? `${clock(waiting.pausedMs)} paused` : clock((waiting.goLive ?? 0) - Date.now()));

  function button(text: string, action: () => Promise<Waiting> | void, primary = false) {
    const b = el('button', { type: 'button', textContent: text, className: primary ? 'primary' : '' });
    b.addEventListener('click', async () => {
      problem = '';
      for (const other of box.querySelectorAll('button')) other.disabled = true;
      try {
        const next = await action();
        if (next) waiting = next;
      } catch (error) {
        problem = message(error);
      }
      draw();
    });
    return b;
  }

  function draw() {
    box.hidden = !waiting.areas.length;
    if (box.hidden) { choosing = null; return; }
    const parts: Node[] = [el('h2', { textContent: 'Waiting to go live' }), el('div', { id: 'clock', textContent: time() })];
    if (!choosing) {
      parts.push(el('p', { textContent: waiting.areas.map((a) => a.label).join(', ') }));
      parts.push(el('menu', {},
        // Cancelling stops the clock while the choice is made.
        button('Cancel', async () => { const next = await bridge.publishPause(); choosing = 'cancel'; return next; }),
        ...(waiting.pausedMs !== null ? [button('Resume', () => bridge.publishResume())] : []),
        button('Publish now', () => { choosing = 'now'; }, true)));
    } else {
      const cancelling = choosing === 'cancel';
      const ticks = waiting.areas.map((a) => el('input', { type: 'checkbox', value: a.id }));
      const every = el('input', { type: 'checkbox' });
      parts.push(el('p', { textContent: cancelling ? 'Tick what to cancel.' : 'Tick what goes live now.' }),
        el('label', { className: 'every' }, every, 'All of them'),
        el('div', { className: 'ticks' }, ...waiting.areas.map((a, i) => el('label', {}, ticks[i], a.label))));
      const go = button(cancelling ? 'Cancel ticked' : 'Publish ticked now', async () => {
        const ids = ticks.filter((t) => t.checked).map((t) => t.value);
        const next = await (cancelling ? bridge.publishCancel(ids) : bridge.publishNow(ids));
        choosing = null;
        return next;
      }, true);
      go.disabled = true;
      const update = () => {
        go.disabled = !ticks.some((t) => t.checked);
        every.checked = ticks.every((t) => t.checked);
      };
      for (const t of ticks) t.addEventListener('change', update);
      every.addEventListener('change', () => {
        for (const t of ticks) t.checked = every.checked;
        update();
      });
      parts.push(el('menu', {},
        button(cancelling ? 'Keep them all' : 'Back', async () => {
          const next = cancelling ? await bridge.publishResume() : undefined;
          choosing = null;
          return next as Waiting;
        }), go));
    }
    if (problem) parts.push(el('p', { textContent: problem }));
    box.replaceChildren(...parts);
  }

  function countdown(next: Waiting) {
    waiting = next;
    draw();
  }

  const refresh = () => bridge.publishStatus().then(countdown, () => {});
  setInterval(() => {
    const shown = document.getElementById('clock');
    if (!shown || box.hidden) return;
    shown.textContent = time();
    // The website puts them live by itself; this just catches up with it.
    if (waiting.goLive !== null && Date.now() > waiting.goLive + 2000) { waiting.goLive = null; void refresh(); }
  }, 1000);
  void refresh();
}
