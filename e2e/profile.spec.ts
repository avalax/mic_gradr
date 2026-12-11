import { installMicrophoneStub } from './support/microphone-stub';
import { expect, test } from './support/fixtures';

// Acceptance test of the user story "keep the setting with which the microphone lay in the target
// range, and take it along as a project". The file format, faulty files and the file dialogs of
// Chrome and Edge are covered by the unit tests; here count what only a browser does: the profile
// comes into being with the completion, survives a reload in the IndexedDB, goes into a real
// download and comes back from a file input.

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

    const { fileName, text } = await app.download(app.page.getByTestId('project-save'));
    expect(fileName).toBe('mic_gradr-project.json');
    await expect(app.page.getByTestId('project-message')).toHaveCount(0);

    // The profile stays in the browser.
    await app.page.reload();
    await app.openTab('Profil');
    await expect(position).toHaveText('Regler auf 2 Uhr');

    // A loaded project replaces it.
    const changed = text.replace('Regler auf 2 Uhr', '47');
    await app.loadProject(changed, 'mein-projekt.json');
    await expect(position).toHaveText('47');
    await expect(app.page.getByTestId('project-message')).toHaveCount(0);
  });
});
