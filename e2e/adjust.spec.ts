import { installMicrophoneStub, setSyntheticPeak } from './support/microphone-stub';
import { expect, test } from './support/fixtures';

// Acceptance test of the measurement, one journey for the user story "see whether the microphone is
// set to the right level". The rules of the verdict and the states of the store are covered by the
// unit tests; here counts what only a real browser does: the audio of a stream reaches the meter,
// and the verdict follows a change of the level.

test.describe('Adjust level', () => {
  test('The measurement starts, judges the speech, follows a change of the level and stops', async ({
    app,
  }) => {
    await installMicrophoneStub(app.page, { peak: -2 });
    await app.open();
    const toggle = app.measureToggle;
    const { verdict } = app;
    await expect(app.page.getByTestId('stage-band')).toHaveText('Keine Messung');

    await app.startMeasurement();
    await expect(app.page.getByTestId('stage-band')).toHaveText(
      'Messung läuft · Synthetisches Mikrofon',
    );
    await expect(verdict).toHaveText('Pegel zu hoch');
    await expect(app.tab('Aussteuern')).toContainText('Pegel zu hoch');

    // Within the hold of the peak the verdict follows the quieter speech.
    await setSyntheticPeak(app.page, -8);
    await expect(verdict).toHaveText('Pegel im Zielbereich');
    await expect(app.page.getByRole('meter', { name: 'Spitzenpegel' })).toHaveAttribute(
      'aria-valuetext',
      /dBFS/,
    );

    // The tab "Pegel" shows the same measurement with all its values.
    await app.openTab('Pegel');
    await expect(verdict).toHaveText('Pegel im Zielbereich');
    await expect(app.page.getByTestId('level-history')).toBeVisible();
    await expect(app.page.locator('[data-value="heldPeak"]')).toContainText('dBFS');
    await expect(app.tab('Pegel')).toContainText('im Zielbereich');

    await toggle.click();
    await expect(toggle).toHaveText('Messung starten');
    await expect(app.page.getByTestId('stage-band')).toHaveText('Keine Messung');
    await expect(app.tab('Pegel')).toContainText('Keine Messung');
  });
});
