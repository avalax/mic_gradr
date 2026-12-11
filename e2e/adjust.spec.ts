import { installMicrophoneStub, setSyntheticPeak } from './support/microphone-stub';
import { expect, test } from './support/fixtures';

// Acceptance test of the adjustment, one journey for the user story "see whether the microphone is
// set to the right level". The ranges, the verdict of a round and the states of the store are
// covered by the unit tests; here counts what only a real browser does: the audio of a stream
// reaches the meter, a recording ends after its seconds of audio time, a round leads to its result
// and the next round to the completion, and a recording plays to its end.

test.describe('Adjust level', () => {
  test('Rounds of three recordings lead to the result and, with the control changed, to the completion', async ({
    app,
  }) => {
    // Two rounds of three recordings of 3 s each.
    test.slow();
    await installMicrophoneStub(app.page, { peak: -14 });
    await app.open();
    const band = app.page.getByTestId('stage-band');
    await expect(band).toHaveText('Keine Messung');
    await app.chooseRecordingSeconds('3 s');
    await expect(app.page.locator('[data-step="record"]')).toContainText('je 3 s');

    await app.startMeasurement();
    await expect(band).toHaveText('Aufnahme · Runde 1 · Synthetisches Mikrofon');
    await expect(app.page.getByTestId('reading-title')).toContainText('1. Mal: leise');
    await expect(app.tab('Aussteuern')).toContainText('Runde 1 · Aufnahme');

    // Round 1: the speaker reads each time louder, the usual recording above the target range.
    await app.record('quiet');
    await setSyntheticPeak(app.page, -2);
    await app.record('usual');
    await setSyntheticPeak(app.page, -1);
    await app.record('loud');
    await expect(band).toHaveText('Ergebnis · Runde 1 · Synthetisches Mikrofon');
    await expect(app.page.getByTestId('round-verdict')).toHaveText('Pegel zu hoch');
    await expect(app.instruction).toHaveText('Regler im Betriebssystem senken');
    await expect(app.tab('Aussteuern')).toContainText(/Regler um etwa \d+ dB senken/);

    // The place of the control decides the wording of the instruction.
    await app.page.getByRole('radio', { name: /Am Audiointerface oder Mikrofon/ }).click();
    await expect(app.instruction).toHaveText('Regler am Gerät zurückdrehen');

    // Round 2 with the control turned down. The quiet recording waits until the hold of the peak
    // has let go of the loud speech of round 1.
    await setSyntheticPeak(app.page, -20);
    await app.page.getByTestId('round-again').click();
    await expect(band).toHaveText('Aufnahme · Runde 2 · Synthetisches Mikrofon');
    await expect(app.page.getByTestId('value-quiet')).toHaveText(/^−20,\d dBFS$/);
    await app.record('quiet');
    await setSyntheticPeak(app.page, -8);
    await app.record('usual');
    await setSyntheticPeak(app.page, -4.5);
    await app.record('loud');
    await expect(app.instruction).toHaveText('Aussteuerung abgeschlossen');
    await expect(app.tab('Aussteuern')).toContainText('Aussteuerung abgeschlossen');

    // A recording plays through the loudspeaker of the browser and gives its button back at its end.
    const play = app.page.getByRole('button', { name: 'Aufnahme „normal“ abspielen' });
    await play.click();
    const stop = app.page.getByRole('button', { name: 'Aufnahme „normal“ anhalten' });
    await expect(stop).toBeVisible();
    await expect(play).toBeVisible();

    // The tab "Prüfen" shows the same measurement with all its values; usual speech lies in the
    // target range.
    await setSyntheticPeak(app.page, -8);
    await app.page.getByTestId('goto-pegel').click();
    await expect(app.tab('Prüfen')).toHaveAttribute('aria-selected', 'true');
    await expect(app.verdict).toHaveText('Pegel im Zielbereich');
    await expect(app.page.getByTestId('level-history')).toBeVisible();
    await expect(app.page.locator('[data-value="heldPeak"]')).toContainText('dBFS');
    await expect(app.page.getByRole('meter', { name: 'Spitzenpegel' })).toHaveAttribute(
      'aria-valuetext',
      /dBFS/,
    );

    await app.measureToggle.click();
    await expect(app.measureToggle).toHaveText('Messung starten');
    await expect(app.page.getByTestId('stage-band')).toHaveText('Keine Messung');
    await expect(app.tab('Prüfen')).toContainText('Keine Messung');
  });
});
