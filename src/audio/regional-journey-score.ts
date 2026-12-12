// Original regional score, using the existing deck's 16 steps per bar.
// A dot releases the line, a dash holds it, and the spacing groups quarter beats.

type Instrument = 'bassoon' | 'bass' | 'pluck' | 'mallet' | 'choir';
type PartParser<Part> = (instrument: Instrument, level: number, pattern: string) => Part;
type ScoreTrack<Part> = { bpm: number; parts: Part[] };

export type RegionalJourneyTrackId = 'resort_shore' | 'bone_appetit_galley' | 'heights_ridge' | 'de_nile_interior';

const bars = (...phrases: string[]) => phrases.join(' | ');

// Shore and galley share D-B-G-A. The shore lets the reply ring above a gently moving bass.
const SHORE_CALL = bars(
  '. . . .    . D5 - B4  - G4 - .   A4 - . .',
  'E5 - - D5  - . C5 -   . G4 - .   . . . .',
  '. B4 - G4  - . E4 -   . G4 - B4  . . . .',
  'A4 - D5 -  . A4 - .   G4 - . .   . . . .',
  '. D5 - B4  - . G4 -   . A4 - B4  . . . .',
  '. E5 - C5  - . G4 -   C5 - . .   . . . .',
  'B4 - - G4  . E4 - .   A4 - G4 -  . . . .',
  'A4 - . D5  - . F#4 -  . D4 - .   . . . .',
);

const SHORE_BASS = bars(
  '. . . .    . G2 - -   . . D3 -   . . . .',
  'C3 - - .   . . G2 -   . C3 - .   . . . .',
  'E3 - - .   . . B2 -   . E3 - .   . . . .',
  'D3 - - .   . . A2 -   . D3 - .   . . . .',
  'G2 - - .   . . D3 -   . G2 - .   . . . .',
  'C3 - - .   . . G2 -   . C3 - .   . . . .',
  'E3 - - .   . . B2 -   . E3 - .   . . . .',
  'D3 - - .   . . A2 -   . D3 - .   . . . .',
);

const SHORE_STRINGS = bars(
  '. . . .    . . . D4   . . . .    . . . .',
  '. . G3 .   . E4 . .   . G3 . .   . . . .',
  '. . B3 .   . G3 . .   . B3 . .   . . . .',
  '. . D4 .   . A3 . .   . D4 . .   . . . .',
  '. . B3 .   . . D4 .   . A3 . .   . . . .',
  '. . G3 .   . E4 . .   . G3 . .   . . . .',
  '. . E3 .   . . B3 .   . G3 . .   . . . .',
  '. . A3 .   . F#3 . .  . A3 . .   . . . .',
);

// At the working benches the same answer sits an octave lower, with paired offbeats.
const GALLEY_CALL = bars(
  '. . . .    . . D4 .   B3 . G3 .  A3 - . .',
  '. E4 . G3  . . B3 .   E4 - . .   . . . .',
  '. D4 . C4  . . E3 .   G3 - . .   . . . .',
  '. A3 . D4  . . A3 .   F#3 - . .  . . . .',
  '. D4 . B3  . . G3 .   A3 - B3 .  . . . .',
  '. G4 . E4  . . B3 .   G3 - . .   . . . .',
  '. E4 . C4  . . G3 .   D4 - . .   . . . .',
  '. A3 . D4  . . F#3 .  A3 - . .   . . . .',
);

const GALLEY_BASS = bars(
  '. . . .    . . G2 -   . D3 . .   . . . .',
  'E2 - . .   B2 . . E3  . . E2 -   . . . .',
  'C3 - . .   G2 . . C3  . . C3 -   . . . .',
  'D3 - . .   A2 . . D3  . . D3 -   . . . .',
  'G2 - . .   D3 . . G2  . . G2 -   . . . .',
  'E2 - . .   B2 . . E3  . . E2 -   . . . .',
  'C3 - . .   G2 . . C3  . . C3 -   . . . .',
  'D3 - . .   A2 . . D3  . . A2 -   . . . .',
);

const GALLEY_STRINGS = bars(
  '. . . .    . . . .    . D3 . .   . . . .',
  '. . G3 .   . E3 . .   . B3 . .   . . . .',
  '. . E3 .   . G3 . .   . E3 . .   . . . .',
  '. . F#3 .  . A3 . .   . D4 . .   . . . .',
  '. . D3 .   . G3 . .   . D4 . .   . . . .',
  '. . E3 .   . B3 . .   . G3 . .   . . . .',
  '. . C3 .   . G3 . .   . E3 . .   . . . .',
  '. . A3 .   . F#3 . .  . D3 . .   . . . .',
);

// The ridge and tomb answer with D-F-E-A across an open fifth.
const RIDGE_CALL = bars(
  '. . . .    D5 - F5 -  . E5 - .   A4 - . .',
  'A4 - - G4  - . F4 -   - . D4 -   . . . .',
  '. F5 - A5  - . G5 -   . D5 - .   . . . .',
  'E5 - - D5  - . A4 -   . . . .    . . . .',
  'D5 - - F5  - . E5 -   - . A4 -   . . . .',
  '. C5 - A4  - . F4 -   . A4 - .   . . . .',
  'G4 - - A4  - . D5 -   . C5 - .   . . . .',
  '. E5 - D5  - . A4 -   . D5 - .   . . . .',
);

const RIDGE_CHOIR = bars(
  '. . . .    D3 - - -   - - . .    . . . .',
  'G3 - - -   - - - -   . . . .    . . . .',
  'F3 - - -   - - - -   . . . .    . . . .',
  'A3 - - -   - - . .   . . . .    . . . .',
  'D3 - - -   - - - -   . . . .    . . . .',
  'F3 - - -   - - . .   . . . .    . . . .',
  'G3 - - -   - - - -   . . . .    . . . .',
  'D3 - - -   - - . .   . . . .    . . . .',
);

const RIDGE_STRINGS = bars(
  '. . . .    . . . .    A3 . . .   . . . .',
  '. . D4 .   . . . .    . G3 . .   . . . .',
  '. . C4 .   . . . .    . A3 . .   . . . .',
  '. . E4 .   . . . .    . A3 . .   . . . .',
  '. . A3 .   . . . .    . D4 . .   . . . .',
  '. . C4 .   . . . .    . D4 . .   . . . .',
  '. . D4 .   . . . .    . G3 . .   . . . .',
  '. . A3 .   . . . .    . D4 . .   . . . .',
);

// Inside De Nile, the reed has time to finish the answer. The final bar returns to D.
const NILE_CALL = bars(
  '. . . .    D4 - F4 .  E4 - . A3  - . . .',
  '. F3 - C4  - . D4 -   - . F4 -   . . . .',
  '. G3 - D4  - . F4 -   - . G4 -   . . . .',
  'E4 - - D4  - . A3 -   - . . .    . . . .',
  'D4 - - .   F4 - . E4  - - . A3   - . . .',
  '. A3 - Bb3 - . D4 -   - . F4 -   . . . .',
  'G3 - - D4  - . C4 -   - . A3 -   . . . .',
  '. E4 - D4  - . A3 -   - . D4 -   . . . .',
);

const NILE_PEDAL = bars(
  '. . . .    D2 - - -   - - - .    . . . .',
  'Bb2 - - -  - - - -   - - . .    . . . .',
  'G2 - - -   - - - -   - - . .    . . . .',
  'A2 - - -   - - - -   - - . .    . . . .',
  'D2 - - -   - - - -   - - . .    . . . .',
  'F2 - - -   - - - -   - - . .    . . . .',
  'G2 - - -   - - - -   - - . .    . . . .',
  'D2 - - -   - - - -   - - . .    . . . .',
);

const NILE_STRINGS = bars(
  '. . . .    . . . .    A2 . . .   . . . .',
  '. . F3 .   . . . .    . Bb3 . .  . . . .',
  '. . D3 .   . . . .    . Bb3 . .  . . . .',
  '. . A3 .   . . . .    . E3 . .   . . . .',
  '. . A2 .   . . . .    . D3 . .   . . . .',
  '. . F3 .   . . . .    . D3 . .   . . . .',
  '. . D3 .   . . . .    . G3 . .   . . . .',
  '. . A2 .   . . . .    . D3 . .   . . . .',
);

/** Cue definitions only. Inject the existing audio.ts part parser when building TRACKS. */
export function makeRegionalJourneyScore<Part>(
  part: PartParser<Part>,
): Record<RegionalJourneyTrackId, ScoreTrack<Part>> {
  return {
    resort_shore: {
      bpm: 96,
      parts: [part('mallet', .26, SHORE_CALL), part('bass', .23, SHORE_BASS), part('pluck', .15, SHORE_STRINGS)],
    },
    bone_appetit_galley: {
      bpm: 108,
      parts: [part('bassoon', .24, GALLEY_CALL), part('bass', .28, GALLEY_BASS), part('pluck', .17, GALLEY_STRINGS)],
    },
    heights_ridge: {
      bpm: 82,
      parts: [part('mallet', .23, RIDGE_CALL), part('choir', .13, RIDGE_CHOIR), part('pluck', .13, RIDGE_STRINGS)],
    },
    de_nile_interior: {
      bpm: 72,
      parts: [part('bassoon', .23, NILE_CALL), part('bass', .22, NILE_PEDAL), part('pluck', .15, NILE_STRINGS)],
    },
  };
}
