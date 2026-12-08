import { expect, test } from './support/fixtures';

// Acceptance test of the frame of the app: what only a real layout engine shows.

test('The selected tab merges into the frame, and the frame keeps to the window', async ({
  app,
}) => {
  await app.open();
  const tab = await app.tab('Aussteuern').boundingBox();
  const panel = await app.page.getByRole('tabpanel').locator('..').boundingBox();
  expect(tab).not.toBeNull();
  expect(panel).not.toBeNull();
  // The tab overlaps the top edge of the frame by its border, so that both read as one shape.
  expect((tab?.y ?? 0) + (tab?.height ?? 0)).toBeCloseTo((panel?.y ?? 0) + 1, 0);
  // No horizontal scrolling on a narrow window.
  await app.page.setViewportSize({ width: 360, height: 700 });
  const overflow = await app.page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
