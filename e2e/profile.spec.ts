import { installMicrophoneStub, setSyntheticPeak } from './support/microphone-stub';
import { expect, test } from './support/fixtures';

// Acceptance test of the user story "keep the setting with which the microphone lay in the target
// range, and take it along as a project". The file format, faulty files and the file dialogs of
// Chrome and Edge are covered by the unit tests; here count what only a browser does: the profile
// comes into being with the completing round, with the sound the audio context delivered, survives a
// reload in the IndexedDB, goes into a real download and comes back from a file input.

// The tag and the seconds of each WAV file in a saved project.
function recordingsOf(text: string): Record<string, { tag: string; seconds: number }> {
  const { recordings } = JSON.parse(text) as {
    recordings: Record<string, { encoding: string; data: string }>;
  };
  return Object.fromEntries(
    Object.entries(recordings).map(([loudness, { data }]) => {
      const wav = Buffer.from(data, 'base64');
      const seconds = (wav.length - 44) / 2 / wav.readUInt32LE(24);
      return [loudness, { tag: wav.toString('latin1', 0, 4), seconds }];
    }),
  );
}

test.describe('Profile', () => {
  test('The completion makes the profile, which survives a reload and goes into a project file and back', async ({
    app,
  }) => {
    // A round of three recordings of 3 s each.
    test.slow();
    await installMicrophoneStub(app.page, { peak: -20 });
    await app.open();
    await app.openTab('Profil');
    await expect(app.page.getByTestId('profile-empty')).toBeVisible();
    await expect(app.page.getByTestId('project-save')).toBeDisabled();

    await app.openTab('Aussteuern');
    await app.chooseRecordingSeconds('3 s');
    await app.page.getByTestId('control-position').fill('Regler auf 2 Uhr');
    await app.startMeasurement();
    await app.record('quiet');
    await setSyntheticPeak(app.page, -8);
    await app.record('usual');
    await setSyntheticPeak(app.page, -4.5);
    await app.record('loud');
    await expect(app.instruction).toHaveText('Aussteuerung abgeschlossen');
    await app.page.getByTestId('goto-profile').click();
    await expect(app.tab('Profil')).toHaveAttribute('aria-selected', 'true');
    const position = app.page.locator(
      '[data-testid="profile-facts"] [data-fact="controlPosition"]',
    );
    await expect(position).toHaveText('Regler auf 2 Uhr');
    await expect(app.page.locator('[data-fact="peak"]')).toContainText('im Zielbereich');
    // The profile keeps the three recordings of the round, and the file takes them.
    const recording = app.page.locator('[data-testid="project-facts"] [data-fact="recording"]');
    const included = 'leise, normal, laut · je 3 s, enthalten';
    await expect(recording).toHaveText(included);

    const { fileName, text } = await app.download(app.page.getByTestId('project-save'));
    expect(fileName).toBe('mic_gradr-project.json');
    // A frame of the screen later than the analyser reaches leaves a gap (see the level tap), so a
    // recording may lack a few milliseconds of its 3 s.
    const recordings = recordingsOf(text);
    expect(Object.keys(recordings)).toEqual(['quiet', 'usual', 'loud']);
    for (const { tag, seconds } of Object.values(recordings)) {
      expect(tag).toBe('RIFF');
      expect(seconds).toBeGreaterThan(2.9);
      expect(seconds).toBeLessThanOrEqual(3);
    }
    await expect(app.page.getByTestId('project-message')).toHaveCount(0);

    // The profile stays in the browser, with its sound.
    await app.page.reload();
    await app.openTab('Profil');
    await expect(position).toHaveText('Regler auf 2 Uhr');
    await expect(recording).toHaveText(included);

    // A loaded project replaces it.
    const changed = text.replace('Regler auf 2 Uhr', '47');
    await app.loadProject(changed, 'mein-projekt.json');
    await expect(position).toHaveText('47');
    await expect(recording).toHaveText(included);
    await expect(app.page.getByTestId('project-message')).toHaveCount(0);

    // Without the checkbox the file leaves the recordings out.
    await app.page.getByTestId('project-recording').uncheck();
    await expect(recording).toHaveText('leise, normal, laut · je 3 s, nicht enthalten');
    const without = await app.download(app.page.getByTestId('project-save'));
    expect(JSON.parse(without.text)).not.toHaveProperty('recordings');
  });
});
