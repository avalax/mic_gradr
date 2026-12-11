# Plan: adjusting in rounds

Decided on 2026-12-11 with the mockups in [`docs/mockups/`](mockups/index.html). The tab
"Aussteuern" becomes a loop of two steps, "Aufnahme" and "Ergebnis"; it brings back what the second
mockup set called "Einmessen" (quiet, usual and loud speech) and the estimated position of the
control ("Richtwert"), without a tab or an entry of their own. This file is the plan for building
it. Once the last step is merged, its content lives in [PLAN.md](../PLAN.md) and
[README.md](../README.md), and the file goes.

## Tabs

**Aussteuern · Prüfen · Profil.** The tab "Pegel" is called "Prüfen" (English "Check"): it is where
the finished adjustment is tested by speaking freely, with all measured values and without any entry.
Its internal id stays `pegel`.

## Aussteuern: a loop of two steps

Mockups: [`aussteuern.html`](mockups/aussteuern.html) (step 1),
[`aussteuern-ergebnis.html`](mockups/aussteuern-ergebnis.html) (step 2) and
[`aussteuern-zustaende.html`](mockups/aussteuern-zustaende.html) (every state). The two cards for
the place of the control and the side column "Ablauf" stay above and beside the stage.

1. **Aufnahme.** The same text is read three times: quiet, usual and loud.
   - The text to read moves from the text column onto the stage. Its heading names the round
     ("Text zum Einspielen · 2. Mal: normal"), its type shows the loudness: quiet small and light,
     usual, loud large and bold.
   - Under the text a time bar for the running recording. It runs for the duration of one
     recording and starts again with each loudness; there is no countdown ring.
   - While recording, the read words are marked; each mark keeps the colour of the level at the
     moment the word was read.
   - Below, three tiles, one per loudness, with a vertical column on a shared dB axis. The head of a
     tile carries its state: "bereit", "● nimmt auf", "✓ aufgenommen", "als Nächstes", "offen",
     "neu aufnehmen", "keine Sprache". Recorded tiles have a dark head, the chosen one a frame, open
     ones a dashed edge.
   - The chosen tile follows the microphone live, with a held peak that falls again as in "Prüfen",
     so that the control shows its effect at once. ● records, ■ aborts, ▷ plays a recording.
   - The tiles are a radio group. After each recording the next missing loudness is chosen; any
     tile can be chosen again and recorded anew while nothing records. Without speech the tile stays
     chosen and the text names the problem.
   - When all three are recorded, the result follows.
2. **Ergebnis.** One row per recording: play button, name with its range, its peak on the scale,
   value and judgment. Above them the verdict of the round and the recommendation for the control,
   below them "Erneut aufnehmen", which starts the next round with three empty tiles.

When all three recordings lie in their ranges, the adjustment is complete: the result says so,
links to "Prüfen" and "Profil", and the profile comes into being.

## Ranges and colours

Each loudness has a wanted range. Its fill (column, bar, row, mark under a word) is **green**
inside it, **yellow** above, **gray** below and **red** when clipped. Ranges have black dashed
edges, as the target range of the meter; there are no other lines.

| Loudness | Wanted range                                                   |
| -------- | -------------------------------------------------------------- |
| quiet    | from 20 dB above the noise floor up to the start of the target |
| usual    | the target range of the settings (speech: −12 to −6 dBFS)      |
| loud     | from the end of the target up to −3 dBFS                       |

The noise floor comes from the pauses of the recordings, as today. A quiet recording above its range
or a loud one below it means the text was read too loud or too quiet; that recording can be repeated.

"Prüfen" uses the same colours: the peak bar follows the verdict (it does already), the mean bar
turns yellow above its range instead of gray.

## Verdict and recommendation of a round

- **Verdict**, the most urgent first: clipping, too high (usual above its range or loud above
  −3 dBFS), too low (usual below its range), signal-to-noise ratio too low (quiet below its range),
  level in the target range.
- **Recommendation:** move the usual peak to the middle of the target range, but only so far that the
  loud peak stays at or below −3 dBFS; a clipped loud recording lowers at least by its reserve. The
  amount is a guide value in whole dB. The control is named after the choice of its place (operating
  system or device).
- **Richtwert:** the position of the control is noted with each round, in the side column "Ablauf".
  For the operating system it is a number from 0 to 100; for a control on the device it is free text
  and there is no estimate. From two rounds at least 10 positions apart, the result names the
  estimated position for the middle of the target range and the range of positions for the whole
  target, on a scale from 0 to 100, assuming the control is linear in dB between the rounds. A
  change of microphone starts again with round 1.

## Recordings, profile and project

- **Duration:** the settings section "Tonaufnahme" chooses the length of each recording: 3, 5 or
  10 s, preset 5 s (instead of 5 to 30 s before the completion).
- **Profile:** it keeps the position of the control and the three recordings of the round that
  completed the adjustment, instead of the last seconds before the completion.
- **Project file:** the three recordings, each as a WAV file in Base64; the checkbox "Tonaufnahme
  mitspeichern" and the row "Tonaufnahme" ("leise, normal, laut · je 5 s, enthalten") stay.
- **Privacy sentence:** "Der Ton verlässt den Browser nicht. Aufgezeichnet werden allein die drei
  Aufnahmen; die der letzten Runde behält das Profil."

## What goes away

The live instruction of "Aussteuern" (`AdjustInstruction`, `instructionOf`), the completion after
10 s in the target range, the recording of the last seconds, the text to read in the text column and
the free field "Stellung des Reglers (freiwillig)", which becomes the position of each round.

## Steps

One pull request each, in this order, each leaving the app whole:

1. Mockups and this plan.
2. Tab "Prüfen": name, text of the text column, colour of the mean.
3. Rounds: recording view and result view with ranges, colours, verdict and recommendation; the
   completion makes the profile with the three recordings; duration per recording in the settings;
   project file with three recordings; the acceptance journeys follow. Without playback and without
   Richtwert.
4. Playing the recordings, in the result and on the recording tiles.
5. Richtwert: the position per round, the estimate in the result, the rounds in the side column.
6. README, PLAN.md and the preview picture; this file goes.

Still open: the check with a real microphone, which may move the thresholds of the speech detection
and the ranges.
