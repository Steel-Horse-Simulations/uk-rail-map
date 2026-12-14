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
      ireland: '#BCE6C9', 'isle-of-man': '#E6DDF3', 'channel-islands': '#F6EBC8', france: '#C7D0F4',
      belgium: '#F9EDAE', netherlands: '#FBD9B5', germany: '#DEDBD5', luxembourg: '#D5E5BF', norway: '#EBD3EA',
      denmark: '#C3E8E2',
    },
    track: '#5A6B7A', disused: '#98A5B1', removed: '#B9C3CC', hatchFill: '#FFFFFF',
    dot: '#FFFFFF', name: '#4A5866', halo: '#FFFFFF',
  },
  dark: {
    sea: '#0F1C24',
    countries: {
      england: '#33373C', scotland: '#243A4C', wales: '#452F33', 'northern-ireland': '#2C4231',
      ireland: '#1F392A', 'isle-of-man': '#383049', 'channel-islands': '#443D28', france: '#2B3158',
      belgium: '#4A431C', netherlands: '#54361D', germany: '#403C38', luxembourg: '#35422A', norway: '#4A2E48',
      denmark: '#1E4341',
    },
    track: '#9AAAB8', disused: '#71808D', removed: '#56626D', hatchFill: '#1B2127',
    dot: '#FFFFFF', name: '#D5DEE6', halo: '#11171C',
  },
};
