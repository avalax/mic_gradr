import { installMicrophoneStub, setSyntheticPeak } from '../support/microphone-stub';
import { expect, test } from '../support/fixtures';

// Renders the picture at the top of the README with the real app (`npm run readme:image`): a
// synthetic microphone, never the voice of a real user. Render it again when the interface changes
// visibly.
test('README picture', async ({ app }) => {
  test.slow();
  await installMicrophoneStub(app.page, { peak: -20, label: 'USB Microphone' });
  await app.open();
  await app.chooseRecordingSeconds('3 s');
  await app.page.getByTestId('control-position').fill('47');
  await app.measureToggle.click();
  // The goal of the tab: a round whose three recordings lie in their ranges.
  await app.record('quiet');
  await setSyntheticPeak(app.page, -8);
  await app.record('usual');
  await setSyntheticPeak(app.page, -4.5);
  await app.record('loud');
  await expect(app.instruction).toHaveText('Level adjusted');
  // The focus ring of the button is no part of the picture.
  await app.page.locator('h1').click();
  await app.page.screenshot({ path: 'docs/preview.png' });
});
