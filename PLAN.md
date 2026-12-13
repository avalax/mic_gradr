# mic_gradr – design and decisions

How the app works inside and why it was built that way. Using the app is described in
[README.md](README.md), working on it in [CONTRIBUTING.md](CONTRIBUTING.md).

This file is written in the present tense and describes the app as it is. A decision keeps its
reason, and an approach that was tried and dropped keeps one sentence saying why, so that nobody
tries it again unknowingly. Measured values name what they were measured on.

## 1. Goal

A single-page web app, purely client-side without a backend, that shows whether a microphone is set
to the right level: from three recordings of the same text, quiet, usual and loud, a verdict, which
control to change in which direction and by about how much, and for the control of the operating
system the position to set it to; then the level of the moment to test the setting. It is meant for
anyone who speaks into a microphone (calls, recordings) and wants the level right before it counts.
The sound never leaves the browser.

The design is in the mockups in [`docs/mockups/`](docs/mockups/index.html). Every tab is built after
them; where the app goes beyond them, the sections below say so.

## 2. User interface

- **Header:** the name of the app, the tabs and the gear menu. The menu is an accordion with at most
  one section open and a short summary on the right of each closed one. It closes with Escape (the
  focus goes back to the gear), a click outside, the gear or the Tab key moving on past it.
- **Tabs:** freely selectable without locks. Below each name is its result, with a mini scale of four
  bars where the result has a quality (`src/ui/tab-status.ts`). Each tab is as wide as its longest
  text, so the tabs do not move when a text changes; the arrow keys move between them (WAI-ARIA
  tabs), as they do in every row of chips.
- **Same frame on every tab:** the work area on the left and the text column on the right. As in the
  mockups, the work area is as wide as its stage, which is as wide as the height of the window
  allows at 16:9, and the text column takes the rest, at least 16rem; the profile has two cards
  instead. A text column of up to 24rem, as the starter had, left the stage at a window of 1280 px
  so narrow that the rows of the result lost their scale. Controls
  share one look: one icon button, one text button, one link, one focus ring (`src/style.css`) and
  one gray scale that keeps its order in the dark appearance, with one surface color (`bg-surface`).
  An action whose control goes away with it hands the focus to a control that stays.
- **Languages:** English (the reference) and German via vue-i18n with typed keys, texts in
  `src/lang/<language>/<area>.json`. The browser language decides, the menu can override it; language
  and appearance are remembered in `localStorage`. The stores keep their messages as keys and
  translate them when shown, so that a language switch reaches them too.

## 3. Tabs

As in the mockups (`docs/mockups/`), without the sample tabs of the starter:

- **Adjust level** (`src/ui/AdjustTab.vue`): above the stage two cards for the place of the control,
  in the operating system (preset) or on the audio interface or microphone. The choice decides the
  wording of the instruction and whether the position of the control is a number with an estimate
  (below); it is kept per microphone in `localStorage` (`src/adjust/`), since a headset and an audio
  interface are set in different places, and a microphone measured for the first time takes the
  choice on the screen. The stage shows the rounds (below) in two views:
  - **Recording** (`RecordingView.vue`): the text to read aloud (the opening of "The North Wind and
    the Sun", the usual text for speech samples) with its round and loudness in the heading
    ("1st time: quiet") and its type after the loudness, a time bar that runs once per recording,
    and the read words marked in the colour of the level at the moment they were read. Below it
    three tiles (`TakeTiles.vue`), a radio group with a column each on a shared dB axis: the chosen
    tile follows the microphone live with the held speech peak of the meter, a recorded one shows
    its peak; the head names the state, ● records and ■ aborts, ▷ plays a recorded one. A silent or
    processed signal is named under the tiles with the advice of "Check level".
  - **Result** (`ResultView.vue`): the verdict of the round with the usual peak, the instruction
    that names the control, the direction and the change in dB (`round-view.ts`), on Windows with
    the link to the sound settings (`ms-settings:sound`, the only system that offers a web page such
    an address), and one row per recording with ▷, its peak against its own range and its
    judgment; while a recording plays, its bar follows the sound. "Record again" starts the next
    round; a recording read too loud or too quiet is recorded anew on its own. A completed
    adjustment links to "Check level" and to the profile. The result appears as in the mockup: the
    peaks grow one after the other, each judgment follows its peak, then the verdict and the
    instruction, 3.6 s in all, with reduced motion at once (CSS transitions from `@starting-style`,
    without timers). Below the rows the dB scale names its marks; where it is narrower than
    9.5rem, the label −6 is left out, which would run into −12 and 0.

  **Playing** (`playback.ts`, `src/microphone/sound-output.ts`): a recording plays once through an
  audio context of its own, which closes at the end, so that the measurement goes on undisturbed.
  One plays at a time: another one stops it, its button again stops it, and leaving the view stops
  it, so that no sound plays without its button. While it plays its button is filled and shows ■.
  The bar follows the peak of the 85 ms before the moment played, the span of a level of the meter
  (`peakAt`). While a recording runs, nothing plays and the play buttons rest, so that the
  loudspeaker does not reach the microphone; the mockups showed the button there, the rest is an
  addition of the app.

  Every fill of the tab (column, row, word mark) is green inside the range of its loudness, yellow
  above, gray below and red when clipped; range edges are dashed in the colour of the text. Beside
  the stage the side column "Steps" marks what is done and takes the position of the control: a
  number from 0 to 100 for the operating system, free text for a knob on the device (kept as long
  as the page). Below the field it lists the rounds so far, each with its position and its usual
  peak. The column is 14rem wide, as "Values" in "Check level", so that the stage keeps its size
  between the tabs; the mockup gave it 15rem. The text column says how the tab goes and where the
  control of the operating system lies, with the system of the browser chosen first
  (`operating-system.ts`, after the user agent).

- **Check level** ("Prüfen", `src/ui/LevelTab.vue`, id `pegel`): where the finished adjustment is
  tested by speaking freely; the name says so, since "Level" alone did not. The same stage with the
  advice under the meter, the mean and the history of the last 10 s, and the side column "Values"
  with every measured value and "Reset values". As every range of the app, the bars are green
  inside their range, yellow above and gray below: the peak bar follows the verdict, the mean bar
  its own range.
- **Profile** (`src/ui/ProfileTab.vue`), after the export of cam_gradr: on the left the one profile
  as a table that cannot be changed, on the right the card "Save project" with what the file holds,
  the checkbox "Include the sound recording" while the profile has one, and the buttons "Save
  project" and "Load project" (section 6). The tab names what it holds instead of a result, without
  a scale.

Both share the stage (`LevelStage.vue`: band, placeholder, error, the hint over the bottom edge
while measuring). Before the measurement and after an error the placeholder only names what is
missing; the measurement starts with the switch in the header alone, the one colored main action of
the view. A second button "Start measurement" on the stage, green or outlined, was mocked and
dropped by the user. They share the verdict line (`VerdictLine.vue`, with the signal-to-noise
ratio instead of the peak when that is too low).

**Rounds** (`src/adjust/round-store.ts`): the same text is recorded quiet, usual and loud. A
recording starts the values of the meter afresh and ends with the block that reaches the length the
settings name, in audio time of the measurement (a watch with `flush: 'sync'`, so that this block
belongs to it); its values are those of the meter (`readTake`) and its sound the fresh samples since
the start. A recording without speech keeps its tile chosen. After each recording the next missing
loudness is chosen; after the third the result follows. A round whose three recordings lie in their
ranges completes the adjustment: the tab reads "Level adjusted", and the profile comes into being
(section 6); the next completion replaces it. Stopping the measurement aborts a running recording;
another microphone starts again with round 1. Under its name the tab names the round while it
records and the change at the control after it ("Lower the control by about 6 dB"). Before the
rounds the tab gave a live instruction while the user spoke freely and completed after 10 s in the
target range. It went when recordings of quiet and loud speech and the estimated position were
wanted as well: mockups with the three as separate ways confused, and one loop of rounds covers
them all.

**Position and estimate** (`src/adjust/estimate.ts`): when the result of a round appears, the
position in the field is noted with the round; afterwards the field belongs to the next round, since
the instruction asks to change the control and enter the new position before recording again. A
round that completes the adjustment asks for no change: while its result is shown, the field stays
with it, so that a position entered late or corrected reaches the round and the profile, which is
made anew with it. For
the control of the operating system the result estimates the position from the newest round and the
newest earlier one at least 10 positions away, assuming that the control is linear in dB between
them: the position the recommended change leads to ("Richtwert") and the positions that put the
usual peak into the target range, drawn on the scale of the control (`PositionScale.vue`) under the
instruction, which names the position too. Two positions closer than 10 are named instead. There is
no estimate after a clipped round (its peak hides the real level), where the level did not rise with
the position, or where the change leads off the scale; a knob on the device has no scale. The
entered position is written on the scale unless it lies within 10 of an end, where it would crowd
the 0 or the 100 (as in the mockup, which leaves out 95).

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
  high (signal-to-noise ratio below 30 dB), in the target range. Only the speech peak is judged
  against the target range (preset for speech: −12 to −6 dBFS); the mean range (−24 to −16 dBFS) is
  shown, not judged. The noise only counts once the level is right. The settings accept a range in
  whole dB on the scale of the meters (−60 to 0 dBFS) whose start lies below its end
  (`isValidTarget`).
- **Adjustment:** peaks outside the target move to its middle, in whole dB, as a guide value
  because no control is marked in dB. A clipped signal drops at least by the reserve above the
  target (6 dB with the preset), at least 1 dB where the target reaches 0 dBFS, since the clipped
  peak hides how high it really was.
- **Round** (`round.ts`): each loudness has its range. Quiet reaches from 20 dB above the noise floor
  of the quiet recording up to the start of the target, usual is the target range, loud reaches from
  its end up to −3 dBFS. A recording lies below, inside or above its range, or is clipped. The
  verdict of the round, the most urgent first: clipping, too high (usual above its range or loud
  above −3 dBFS), too low (usual below its range), noise too high (quiet below its range), repeat a
  recording (quiet read too loud or loud too quiet), in the target range. The change moves the usual
  peak to the middle of the target, but only so far that the loud one stays at or below −3 dBFS. A
  clipped round lowers at least by the larger of the two steps, the usual peak to the middle and the
  loud one to −3 dBFS, and at least by 1 dB, since the clipped peak hides how high it really was.
  Where the limit leaves no room for usual and loud, the result asks to read loud more quietly.

The values above are assumptions. They were checked on the reading text of the app, spoken by the
Windows speech synthesizer (voice Hedda, 48 kHz, 21 s) with added uniform noise: at gains of −18,
−6, 0, +6 and +12 dB the verdicts were too low, in the target range, too high and twice clipping,
stable over the whole text; the noise floor came out within 0.1 dB of the added −60, −50 and
−35 dBFS. A synthesized voice has steadier pauses than a person; the values, the ranges of a round
among them, are still to be checked on a real microphone.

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
  frame is skipped, or its samples would count twice. The newest samples of each block, as many as
  the audio time since the one before, are its fresh samples; joined, they give the sound for the
  recording. Measured with a 440 Hz tone in Chrome and Firefox: 6 s of a steady tone joined without
  a single jump, and in the saved recording of a tone switched on and off every 300 ms the only
  jumps were those of the about 33 switches. A frame later than the analyser reaches (a hidden page has none)
  leaves a gap. An `AudioWorklet` would deliver every sample exactly once, but needs a module of its
  own in the worklet scope; the analyser is enough for levels and recording.
- **Settings** (`MicrophoneSettings.vue`, `ProcessingSettings.vue`), the first two sections of the
  menu behind the gear, after the camera of cam_gradr: the microphone is chosen in a list with the
  default one first; a choice applies at once and starts the values afresh, and it is not kept
  beyond the page. Below it what the browser reports about the track (sample rate, channels,
  resolution, latency, muted), "not reported" where it says nothing; Firefox reports only the
  channels. The processing section names what the browser really does and offers to measure with
  the processing of conferencing programs (kept in `localStorage`): the app then asks for gain
  control, noise and echo suppression, and judges the level it gets, since that is what the user
  wants to see. Without that choice a processing the browser applies anyway makes the verdict
  "measurement not reliable", whose advice points to this section. The section "Target range"
  (`TargetSettings.vue`) has a field for each end of the peak and the mean range. A field takes its
  value when it is left or stepped; a value the range cannot take (off the scale, a fraction, the
  start not below the end) gives way to the one that applies. The range is kept in `localStorage` as
  JSON (`preference.ts`); a stored text the settings would not accept gives the preset. The section
  "Sound recording" (`RecordingSettings.vue`) chooses the length of each recording of a round, 3, 5
  or 10 s, preset 5 s, kept in `localStorage`.
- **Store** (`microphone-store.ts`): idle, starting, live or error. Each start begins a new meter. A
  start that a stop or a newer start overtook closes what it opened and reports nothing. When the
  browser ends the track (the device was unplugged), the measurement ends with "disconnected". After
  "no microphone found", connecting a device starts the measurement by itself, as the stage promises.
  If the browser processes the signal anyway, the verdict is "measurement not reliable". The store
  holds the target range: verdict, adjustment, meters, history and the texts that name the range
  follow a change at once. The profile table judges its peak against the range that applies. It
  keeps the fresh samples of the last 10 s, the longest recording, in a ring
  (`src/level/sample-tail.ts`), filled before the meter, so that the block that ends a recording
  belongs to it; the ring begins afresh with the values, so that a recording holds its own sound
  alone. A late frame leaves a gap (above): in the acceptance tests a recording of 3 s once lacked
  27 ms.
- **Acceptance tests** replace `getUserMedia` with a tone in syllables of 300 ms
  (`e2e/support/microphone-stub.ts`), the same in Chrome and Firefox; the fake microphones of the
  browsers differ (a file in Chrome, a steady tone in Firefox). Firefox starts an `AudioContext` only
  with a sound server: on the CI runner, which has none, `resume()` stayed pending and the clock stood
  still, with every pref tried (`media.cubeb.force_null_context`, `media.cubeb.force_mock_context`,
  autoplay allowed). With PulseAudio and its null sink the context runs, so the Firefox job installs
  and starts it (25 to 80 s, after updating the package lists of the image, which had gone
  stale). Chrome runs its context without a sound server.

## 6. Profile and project

`src/profile/` and `src/project/`, after the project of cam_gradr, smaller: there is exactly one
profile, without a name, a list or a way to delete it.

- **Profile** (`profile-store.ts`): made when a round completes the adjustment (the round store
  tells it): the name of the microphone, the place of the control, the speech peak, the mean and
  the signal-to-noise ratio of the usual recording, the position noted with the round, the time and
  the three recordings of the round. Pauses of digital silence give an infinite signal-to-noise
  ratio, which no JSON file can hold; the profile keeps it as not measured. It is kept in the
  IndexedDB of the starter (`src/storage/`, store `profile`), until the next completion or a loaded
  project replaces it. Version 2 of the database drops the store `notes` of the sample app of the starter, which
  version 1 had made in browsers that opened the app back then. A refused storage is named in the
  profile card; the profile then lasts as long as the page. A profile kept before the rounds loads
  without recordings.
- **Project file** (`project.ts`): JSON in the format `mic_gradr-project/1` with the profile and
  when it was saved, under the name `mic_gradr-project.json` (as `cam_gradr-project.json`; the
  mockup had a German file name). Reading checks every entry of the profile and names the first
  wrong one; the reasons are kept as keys and translated when shown. Beside the profile stand its
  recordings under `recordings.quiet`, `.usual` and `.loud`, as cam_gradr keeps its still images:
  each a WAV file with one channel of 16-bit samples (`wav.ts`) written as Base64 (`base64.ts`, from
  cam_gradr), with the encoding `wav-base64`; 5 s at 48 kHz make 640 KB each. Without the checkbox,
  or in a profile without recordings, the entry is missing, and such a file loads with none.
  Reading takes only the three WAV files it writes; anything else is "a sound recording is not
  valid".
- **Saving and loading** (`project-store.ts`, `project-file.ts`, `ProjectBar.vue`): where the
  browser has the system dialogs (Chrome, Edge) the file is chosen there, and saving returns to the
  folder of the last file; otherwise (Firefox) the file is downloaded and loaded through the file
  input. Saving needs a profile. There is no message after saving; a failure floats at the bottom of
  the page (`ProjectStatus.vue`) with the reason in the words of the app (`file-problem.ts`), and
  what the browser threw goes to the console. The checkbox for the sound recording is preset and
  not kept beyond the page, as the checkboxes of cam_gradr. The tab "Profile" does not play the
  recordings; the mockups show no player there.
