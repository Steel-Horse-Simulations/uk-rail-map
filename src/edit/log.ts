// The owner's edits, kept as small notes apart from the imported map.
// A note says which lines (by key) it took away and which it put in their place.
// The map is the imported lines with the notes that are switched on laid over it,
// so updating the imported map never loses an edit.
import type { LonLat } from '../import/geo.ts';
import { boxOf, held, type Box, type Held, type LineStore } from './lines.ts';

export interface Note {
  id: number;
  /** When it was made, in milliseconds. */
  at: number;
  kind: 'delete' | 'tidy' | 'draw' | 'reshape' | 'split';
  label: string;
  /** A place to go to when the note is picked in the list. */
  near: LonLat;
  before: Held[];
  after: Held[];
  /** Put back (or undone): the note is kept in the list but not laid over the map. */
  off: boolean;
}

export interface Display {
  /** Imported lines (by position in the file) that are taken off the map. */
  hidden: number[];
  /** Lines the notes draw in their place. */
  added: Held[];
  /** Notes whose lines are no longer in the imported map: they have nothing left to change. */
  stale: Set<number>;
  /** Added lines not saved yet, with the note that made each, for colouring what is being edited. */
  fresh: { line: Held; note: number; index: number }[];
}

const centre = (box: Box): LonLat => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];

export class EditLog {
  notes: Note[] = [];
  /** Notes undone with Undo, most recent last, for Redo. */
  private again: number[] = [];
  private next = 1;
  /** The last note that was saved: lines made by later notes are still being edited. */
  saved = 0;

  /** Records a change as it happens. */
  record(kind: Note['kind'], label: string, before: Held[], after: Held[], near?: LonLat): Note {
    const all = [...before, ...after].flatMap((l) => l.coords);
    const note: Note = { id: this.next++, at: Date.now(), kind, label, near: near ?? centre(boxOf(all)), before, after, off: false };
    this.notes.push(note);
    this.again = [];
    return note;
  }

  /** Notes not saved yet that are on. */
  get unsaved() { return this.notes.filter((n) => !n.off && n.id > this.saved).length; }
  /** Marks everything so far as saved. */
  save() { this.saved = Math.max(0, ...this.notes.map((n) => n.id)); }

  get canUndo() { return this.notes.some((n) => !n.off); }
  get canRedo() { return this.again.length > 0; }

  undo(): Note | null {
    for (let i = this.notes.length - 1; i >= 0; i--) {
      if (!this.notes[i].off) {
        this.notes[i].off = true;
        this.again.push(this.notes[i].id);
        return this.notes[i];
      }
    }
    return null;
  }

  redo(): Note | null {
    const id = this.again.pop();
    const note = this.notes.find((n) => n.id === id);
    if (note) note.off = false;
    return note ?? null;
  }

  /** Puts one change back as imported, whatever order it was made in; or switches it on again. */
  toggle(id: number): Note | null {
    const note = this.notes.find((n) => n.id === id);
    if (!note) return null;
    note.off = !note.off;
    this.again = this.again.filter((a) => a !== id);
    return note;
  }

  /** What to draw: the imported lines under the notes that are on, in the order they were made. */
  display(store: LineStore): Display {
    const hidden = new Set<number>();
    const added = new Map<string, Held>();
    const stale = new Set<number>();
    const madeBy = new Map<string, { note: number; index: number }>();
    for (const note of this.notes) {
      if (note.off) continue;
      let missing = 0;
      for (const gone of note.before) {
        const at = store.byKey.get(gone.key);
        if (added.delete(gone.key)) continue;
        if (at !== undefined && !hidden.has(at)) hidden.add(at); else missing++;
      }
      if (note.before.length && missing === note.before.length) { stale.add(note.id); continue; }
      note.after.forEach((line, index) => { added.set(line.key, line); madeBy.set(line.key, { note: note.id, index }); });
    }
    const fresh = [...added.values()].flatMap((line) => {
      const by = madeBy.get(line.key);
      return by && by.note > this.saved ? [{ line, ...by }] : [];
    });
    return { hidden: [...hidden].sort((a, b) => a - b), added: [...added.values()], stale, fresh };
  }

  /** The lines as they are now: those of the store that are showing, and the ones notes added. */
  current(store: LineStore, area: Box, display = this.display(store)): Held[] {
    const hidden = new Set(display.hidden);
    const out = store.near(area).filter((i) => !hidden.has(i)).map((i) => store.lines[i]);
    for (const line of display.added) {
      const b = boxOf(line.coords);
      if (b[0] <= area[2] && b[2] >= area[0] && b[1] <= area[3] && b[3] >= area[1]) out.push(line);
    }
    return out;
  }

  toJSON() { return { version: 1, notes: this.notes, again: this.again, next: this.next, saved: this.saved }; }

  static from(json: unknown): EditLog {
    const log = new EditLog();
    const data = json as { notes?: Note[]; again?: number[]; next?: number; saved?: number } | null;
    if (!data || !Array.isArray(data.notes)) return log;
    log.notes = data.notes.map((n) => ({
      ...n,
      before: n.before.map((l) => held(l.props, l.coords)),
      after: n.after.map((l) => held(l.props, l.coords)),
    }));
    log.again = (data.again ?? []).filter((id) => log.notes.some((n) => n.id === id));
    log.saved = data.saved ?? 0;
    log.next = Math.max(data.next ?? 1, ...log.notes.map((n) => n.id + 1), 1);
    return log;
  }
}
