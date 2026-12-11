import { installMicrophoneStub } from './support/microphone-stub';
import { expect, test } from './support/fixtures';

// Acceptance test of the user story "keep the setting with which the microphone lay in the target
// range, and take it along as a project". The file format, faulty files and the file dialogs of
// Chrome and Edge are covered by the unit tests; here count what only a browser does: the profile
// comes into being with the completion, with the sound the audio context delivered, survives a
// reload in the IndexedDB, goes into a real download and comes back from a file input.

interface SavedProject {
  recording?: { encoding: string; data: string };
}

// The sample rate and the seconds of the WAV file in a saved project.
function recordingOf(text: string): { tag: string; seconds: number } {
  const { recording } = JSON.parse(text) as SavedProject;
  const wav = Buffer.from(recording?.data ?? '', 'base64');
  return {
    tag: wav.toString('latin1', 0, 4),
    seconds: (wav.length - 44) / 2 / wav.readUInt32LE(24),
  };
}

test.describe('Profile', () => {
  test('The completion makes the profile, which survives a reload and goes into a project file and back', async ({
    app,
  }) => {
    // The adjustment takes 10 s of speech in the target range.
    test.slow();
    await installMicrophoneStub(app.page, { peak: -8 });
    await app.open();
    await app.openTab('Profil');
    await expect(app.page.getByTestId('profile-empty')).toBeVisible();
    await expect(app.page.getByTestId('project-save')).toBeDisabled();

    await app.openTab('Aussteuern');
    await app.page.getByTestId('control-position').fill('Regler auf 2 Uhr');
    await app.startMeasurement();
    await expect(app.instruction).toHaveText('Aussteuerung abgeschlossen', { timeout: 20_000 });
    await app.page.getByTestId('goto-profile').click();
    await expect(app.tab('Profil')).toHaveAttribute('aria-selected', 'true');
    const position = app.page.locator(
      '[data-testid="profile-facts"] [data-fact="controlPosition"]',
    );
    await expect(position).toHaveText('Regler auf 2 Uhr');
    await expect(app.page.locator('[data-fact="peak"]')).toContainText('im Zielbereich');
    // The profile keeps the last 10 s as its sound recording, and the file takes it.
    const recording = app.page.locator('[data-testid="project-facts"] [data-fact="recording"]');
    await expect(recording).toHaveText('10 s, enthalten');

    const { fileName, text } = await app.download(app.page.getByTestId('project-save'));
    expect(fileName).toBe('mic_gradr-project.json');
    expect(recordingOf(text)).toEqual({ tag: 'RIFF', seconds: 10 });
    await expect(app.page.getByTestId('project-message')).toHaveCount(0);

    // The profile stays in the browser, with its sound.
    await app.page.reload();
    await app.openTab('Profil');
    await expect(position).toHaveText('Regler auf 2 Uhr');
    await expect(recording).toHaveText('10 s, enthalten');

    // A loaded project replaces it.
    const changed = text.replace('Regler auf 2 Uhr', '47');
    await app.loadProject(changed, 'mein-projekt.json');
    await expect(position).toHaveText('47');
    await expect(recording).toHaveText('10 s, enthalten');
    await expect(app.page.getByTestId('project-message')).toHaveCount(0);

    // Without the checkbox the file leaves the sound out.
    await app.page.getByTestId('project-recording').uncheck();
    await expect(recording).toHaveText('10 s, nicht enthalten');
    const without = await app.download(app.page.getByTestId('project-save'));
    expect(JSON.parse(without.text)).not.toHaveProperty('recording');
  });
});
