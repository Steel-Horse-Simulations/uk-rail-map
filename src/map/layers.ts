// The on/off switches.
export const SWITCHES = [
  { id: 'streets', label: 'Street map (needs internet)', on: false },
  { id: 'heritage', label: 'Heritage railways', on: true },
  { id: 'metro', label: 'Metro and light rail', on: true },
  { id: 'tram', label: 'Trams', on: true },
  { id: 'miniature', label: 'Miniature railways', on: false },
  { id: 'construction', label: 'Under construction', on: true },
  { id: 'disused', label: 'Disused lines', on: true },
  { id: 'removed', label: 'Removed lines', on: false },
  { id: 'closed', label: 'Closed stations', on: false },
  { id: 'ends', label: 'Where lines go', on: true },
] as const;

export type SwitchId = (typeof SWITCHES)[number]['id'];
export type Switches = Record<SwitchId, boolean>;

export const defaultSwitches = () => Object.fromEntries(SWITCHES.map((s) => [s.id, s.on])) as Switches;
