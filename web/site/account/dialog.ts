// The one pop-up box that sign in, joining and the account page are drawn in.
import { message } from './firebase.ts';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: (Node | string)[]) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

export function field(label: string, props: Partial<HTMLInputElement> = {}) {
  const input = el('input', { type: 'text', ...props });
  return { input, row: el('label', { className: 'field' }, label, input) };
}

let box: HTMLDialogElement | undefined;
let closed: (() => void) | undefined;

export function close() {
  closed = undefined;
  box?.close();
}

export function show(title: string, parts: (Node | string)[], onClose?: () => void) {
  if (!box) {
    box = el('dialog', { className: 'account' });
    box.addEventListener('close', () => { const then = closed; closed = undefined; then?.(); });
    document.body.append(box);
  }
  closed = onClose;
  const x = el('button', { type: 'button', className: 'x', title: 'Close' }, '✕');
  x.addEventListener('click', () => box!.close());
  box.replaceChildren(x, el('h2', {}, title), ...parts);
  if (!box.open) box.showModal();
}

/** Somewhere for a button to say why it did not work. */
export function complaint() {
  const line = el('p', { className: 'error', role: 'alert' });
  return {
    line,
    run(button: HTMLButtonElement, work: () => Promise<unknown>) {
      line.textContent = '';
      button.disabled = true;
      // Called straight away, so a sign-in window still counts as asked for by the press.
      work().catch((error) => { console.error(error); line.textContent = message(error); })
        .finally(() => { button.disabled = false; });
    },
  };
}

export function button(text: string, work: () => Promise<unknown>, says: ReturnType<typeof complaint>, className = '') {
  const node = el('button', { type: 'button', className }, text);
  node.addEventListener('click', () => says.run(node, work));
  return node;
}

/** A box with some fields and one main button, which Enter also presses. */
export function form(title: string, parts: Node[], go: string, work: () => Promise<unknown>,
  options: { before?: Node[]; after?: Node[]; onClose?: () => void } = {}) {
  const says = complaint();
  const submit = el('button', { type: 'submit', className: 'go' }, go);
  const wrap = el('form', {}, ...parts, says.line, submit);
  wrap.addEventListener('submit', (e) => { e.preventDefault(); says.run(submit, work); });
  show(title, [...options.before ?? [], wrap, ...options.after ?? []], options.onClose);
  return says;
}
