import { installMicrophoneStub } from '../support/microphone-stub';
import { expect, test } from '../support/fixtures';

// Renders the picture at the top of the README with the real app (`npm run readme:image`): a
// synthetic microphone, never the voice of a real user. Render it again when the interface changes
// visibly.
test('README picture', async ({ app }) => {
  test.slow();
  await installMicrophoneStub(app.page, { peak: -8, label: 'USB Microphone' });
  await app.open();
  await app.page.getByTestId('control-position').fill('47');
  await app.measureToggle.click();
  await expect(app.verdict).toHaveText('Level in the target range');
  // The goal of the tab: the level is adjusted after 10 s in the target range.
  await expect(app.instruction).toHaveText('Level adjusted', { timeout: 20_000 });
  // The focus ring of the switch is no part of the picture.
  await app.page.locator('h1').click();
  await app.page.screenshot({ path: 'docs/preview.png' });
});
