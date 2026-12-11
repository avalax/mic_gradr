// The operating systems the help of the tab "Adjust level" knows the input volume of.
export type OperatingSystem = 'windows' | 'macos' | 'linux';

export const OPERATING_SYSTEMS: readonly OperatingSystem[] = ['windows', 'macos', 'linux'];

// Opens the sound settings of Windows, where the input volume is. The other systems offer no address
// a web page may open.
export const WINDOWS_SOUND_SETTINGS = 'ms-settings:sound';

// The system the browser runs on, after its user agent. The app is made for computers; where the
// agent names none of the three, Windows is the most likely one.
export function detectSystem(userAgent: string): OperatingSystem {
  if (/Macintosh|Mac OS X/.test(userAgent)) {
    return 'macos';
  }
  return /Linux|X11/.test(userAgent) ? 'linux' : 'windows';
}
