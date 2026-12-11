// Paths of the line icons (see LineIcon.vue) that more than one place draws, or that have a name
// worth keeping. Drawn on 24 × 24 with round strokes of 1.8.

// Cross: closes a message.
export const CROSS_PATH = 'M6 6l12 12M18 6 6 18';

// Chevron pointing down: opens a list or a section; turned for "close".
export const CHEVRON_PATH = 'M6 9l6 6 6-6';

// Gear: the settings.
export const GEAR_PATHS = [
  'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
] as const;

// Play and stop: a recording.
export const PLAY_PATH = 'M8 5v14l11-7z';
export const STOP_PATH = 'M7 7h10v10H7z';

// A loudspeaker with one, two or three waves: the loudness of a recording without words.
export const SPEAKER_PATH = 'M3 9h4l5-4v14l-5-4H3z';
export const WAVE_PATHS = [
  'M15.5 9.5a3.5 3.5 0 0 1 0 5',
  'M18.5 7a7 7 0 0 1 0 10',
  'M21 4.5a10.5 10.5 0 0 1 0 15',
] as const;
