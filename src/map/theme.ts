// The colours approved in DESIGN.md. Shared by the computer app and, later, the website.
export type Mode = 'light' | 'dark';

export interface Theme {
  sea: string;
  countries: Record<string, string>;
  track: string;
  disused: string;
  removed: string;
  hatchFill: string;
  dot: string;
  name: string;
  halo: string;
}

export const THEMES: Record<Mode, Theme> = {
  light: {
    sea: '#E3F3F9',
    countries: {
      england: '#FFFFFF', scotland: '#BED9EF', wales: '#F5CFCF', 'northern-ireland': '#D4EFD3',
      ireland: '#BCE6C9', 'isle-of-man': '#F7CBCB', 'channel-islands': '#F9D7D9', france: '#C7D0F4',
      belgium: '#F9EDAE', netherlands: '#FBD9B5', germany: '#DEDBD5', luxembourg: '#F7CFA6', norway: '#F4C7D3',
      denmark: '#F9C7C7', switzerland: '#F5B9BC', austria: '#FADEE2', liechtenstein: '#DDEBAA',
      italy: '#D3EBCB', spain: '#F7E3B5', andorra: '#F0D9EB',
      sweden: '#CFE0F7', czechia: '#D2E0F9', poland: '#F9D5E4', slovenia: '#DECDF4', croatia: '#F9D4CC',
    },
    track: '#5A6B7A', disused: '#98A5B1', removed: '#B9C3CC', hatchFill: '#FFFFFF',
    dot: '#FFFFFF', name: '#4A5866', halo: '#FFFFFF',
  },
  dark: {
    sea: '#0F1C24',
    countries: {
      england: '#33373C', scotland: '#243A4C', wales: '#452F33', 'northern-ireland': '#2C4231',
      ireland: '#1F392A', 'isle-of-man': '#512025', 'channel-islands': '#492A31', france: '#2B3158',
      belgium: '#4A431C', netherlands: '#54361D', germany: '#403C38', luxembourg: '#5A3A1C', norway: '#512130',
      denmark: '#5A2329', switzerland: '#6E2A30', austria: '#57363F', liechtenstein: '#4A5522',
      italy: '#2C4228', spain: '#4D3F1A', andorra: '#412C3F',
      sweden: '#243752', czechia: '#1D3659', poland: '#51263C', slovenia: '#4A3468', croatia: '#532A25',
    },
    track: '#9AAAB8', disused: '#71808D', removed: '#56626D', hatchFill: '#1B2127',
    dot: '#FFFFFF', name: '#D5DEE6', halo: '#11171C',
  },
};
