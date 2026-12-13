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
  const position = app.page.getByTestId('control-position');
  await position.fill('70');
  await app.measureToggle.click();
  // A first round with the control too high, so that the column "Steps" lists two rounds.
  await app.record('quiet');
  await setSyntheticPeak(app.page, -2);
  await app.record('usual');
  await setSyntheticPeak(app.page, -1);
  await app.record('loud');
  await expect(app.instruction).toHaveText('Lower the control in the operating system');
  // The goal of the tab: a round whose three recordings lie in their ranges. The quiet recording
  // waits until the hold of the peak has let go of the loud speech of the first round.
  await position.fill('47');
  await setSyntheticPeak(app.page, -20);
  await app.page.getByTestId('round-again').click();
  await expect(app.page.getByTestId('value-quiet')).toHaveText(/^−20\.\d dBFS$/);
  await app.record('quiet');
  await setSyntheticPeak(app.page, -8);
  await app.record('usual');
  await setSyntheticPeak(app.page, -4.5);
  await app.record('loud');
  await expect(app.instruction).toHaveText('Level adjusted');
  // The tab "Check level" shows the usual speech, once the hold has let go of the loud one.
  await setSyntheticPeak(app.page, -8);
  await expect(app.tab('Check level')).toContainText('in the target range');
  // The focus ring of the button is no part of the picture.
  await app.page.locator('h1').click();
  // The result appears with an animation; the picture shows its end.
  await app.page.screenshot({ path: 'docs/preview.png', animations: 'disabled' });
});
