# mic_gradr – design and decisions

How the app works inside and why it was built that way. Using the app is described in
[README.md](README.md), working on it in [CONTRIBUTING.md](CONTRIBUTING.md).

This file is written in the present tense and describes the app as it is. A decision keeps its
reason, and an approach that was tried and dropped keeps one sentence saying why, so that nobody
tries it again unknowingly. Measured values name what they were measured on.

## 1. Goal

A single-page web app, purely client-side without a backend, that shows whether a microphone is set
to the right level: the level of the moment, a verdict on it and which control to change in which
direction. It is meant for anyone who speaks into a microphone (calls, recordings) and wants the
level right before it counts. The sound never leaves the browser.

The design is in the mockups in [`docs/mockups/`](docs/mockups/index.html); they are the
specification until the tabs are built.

## 2. User interface

- **Header:** the name of the app, the tabs and the gear menu. The menu is an accordion with at most
  one section open and a short summary on the right of each closed one. It closes with Escape (the
  focus goes back to the gear), a click outside, the gear or the Tab key moving on past it.
- **Tabs:** freely selectable without locks. Below each name is its result, with a mini scale of four
  bars where the result has a quality (`src/ui/tab-status.ts`). Each tab is as wide as its longest
  text, so the tabs do not move when a text changes; the arrow keys move between them (WAI-ARIA
  tabs), as they do in every row of chips.
- **Same frame on every tab:** the work area on the left and the text column on the right. Controls
  share one look: one icon button, one text button, one link, one focus ring (`src/style.css`) and
  one gray scale that keeps its order in the dark appearance, with one surface color (`bg-surface`).
  An action whose control goes away with it hands the focus to a control that stays.
- **Languages:** English (the reference) and German via vue-i18n with typed keys, texts in
  `src/lang/<language>/<area>.json`. The browser language decides, the menu can override it; language
  and appearance are remembered in `localStorage`. The stores keep their messages as keys and
  translate them when shown, so that a language switch reaches them too.

## 3. Tabs

As in the mockups (`docs/mockups/`), without the sample tabs of the starter:

- **Adjust level** (`src/ui/AdjustTab.vue`): the stage with verdict, peak and meter. The choice of
  the control, the instruction, the side column "Ablauf" and the help in the text column follow.
- **Level** (`src/ui/LevelTab.vue`): the same stage with the mean and the history of the last 10 s,
  and the side column "Values" with every measured value and "Reset values".

Both share the stage (`LevelStage.vue`: band, placeholder, error) and the verdict line
(`VerdictLine.vue`). The tab "Profile" with the project follows. The IndexedDB of the starter
(`src/storage/`) stays for it; nothing uses it yet.

## 4. Level measurement

Pure logic in `src/level/`, without Vue and without the browser; a lint zone keeps it that way.

- **Decibels** (`decibel.ts`): levels are dBFS, 0 at full scale. Every meter of the app shares one
  scale from −60 to 0 dBFS. A block of samples gives its peak and its RMS.
- **Meter** (`meter.ts`): the running measurement is a value that each block of samples replaces,
  so that a store keeps it in a ref. It remembers the blocks of the last 10 s and reads from them:
  - the **noise floor** is the 10 % quantile of the block levels, because speech has pauses and
    their level is the noise of the microphone and the room;
  - a block is **speech** when its RMS lies at least 10 dB above the noise floor and above
    −80 dBFS, the level below which an input counts as silent;
  - the **speech peak** is the highest peak of speech within 3 s before the last speech: the verdict
    stays during a pause and follows a change of the control within seconds;
  - the **mean** is the RMS of the speech blocks, the **signal-to-noise ratio** its distance from
    the noise floor;
  - a **clipping** is a run of blocks with a sample at 0.999 or above, counted once however long it
    lasts.
- **Verdict** (`verdict.ts`), the most urgent first: no signal (nothing above −80 dBFS), measurement
  not reliable (the browser processes the signal), no speech, clipping, too high, too low, noise too
  high (signal-to-noise ratio below 30 dB), in the target range. Only the speech peak is judged against the target range (speech: −12 to −6 dBFS); the mean
  range (−24 to −16 dBFS) is shown, not judged. The noise only counts once the level is right.
- **Adjustment:** peaks outside the target move to its middle, in whole dB, as a guide value
  because no control is marked in dB. A clipped signal drops at least by the reserve above the
  target (6 dB), since the clipped peak hides how high it really was.

The values above are assumptions. They were checked on the reading text of the app, spoken by the
Windows speech synthesizer (voice Hedda, 48 kHz, 21 s) with added uniform noise: at gains of −18,
−6, 0, +6 and +12 dB the verdicts were too low, in the target range, too high and twice clipping,
stable over the whole text; the noise floor came out within 0.1 dB of the added −60, −50 and
−35 dBFS. A synthesized voice has steadier pauses than a person; the values are checked again on a
real microphone once the app measures one.

## 5. Microphone

`src/microphone/`, after the camera of cam_gradr: a thin adapter of the browser, its own error
class, a store with swappable parts and a switch in the header. A lint zone keeps the folder free of
imports from the components.

- **Adapter** (`browser-microphone.ts`): asks `getUserMedia` for the signal without echo
  cancellation, noise suppression and automatic gain control, and reads from `getSettings()` what the
  browser really delivers (a named mode such as `"all"` counts as on). Measured with the fake
  microphones of Chrome 158 and Firefox 159: both switch the three off and report it; Chrome also
  reports sample rate, sample size and latency, Firefox only the channels. The browser's error names
  become codes with a text each (`microphone-error.ts`).
- **Reading the levels** (`level-tap.ts`): an `AnalyserNode` of 4096 samples (85 ms at 48 kHz) is read
  once per frame of the screen. Two frames lay at most 21 ms (Chrome) and 40 ms (Firefox) apart, so
  every sample is read; the blocks overlap, and each stands for the audio time since the one before,
  so that the meter counts every second once. In 7 of 182 frames no audio time had passed; such a
  frame is skipped, or its samples would count twice. An `AudioWorklet` would deliver every sample
  exactly once, but needs a module of its own in the worklet scope; the analyser is enough for peaks
  and levels.
- **Store** (`microphone-store.ts`): idle, starting, live or error. Each start begins a new meter. A
  start that a stop or a newer start overtook closes what it opened and reports nothing. When the
  browser ends the track (the device was unplugged), the measurement ends with "disconnected". After
  "no microphone found", connecting a device starts the measurement by itself, as the stage promises.
  If the browser processes the signal anyway, the verdict is "measurement not reliable".
- **Acceptance tests** replace `getUserMedia` with a tone in syllables of 300 ms
  (`e2e/support/microphone-stub.ts`), the same in Chrome and Firefox; the fake microphones of the
  browsers differ (a file in Chrome, a steady tone in Firefox). Firefox starts an `AudioContext` only
  with a sound server: on the CI runner, which has none, `resume()` stayed pending and the clock stood
  still, with every pref tried (`media.cubeb.force_null_context`, `media.cubeb.force_mock_context`,
  autoplay allowed). With PulseAudio and its null sink the context runs, so the Firefox job installs
  and starts it (about 25 s). Chrome runs its context without a sound server.
