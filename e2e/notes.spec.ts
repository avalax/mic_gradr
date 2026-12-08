import { expect, test } from './support/fixtures';

// Acceptance test of the notes, one journey for the user story "keep notes in the browser". The
// rules of the names, the orders and the messages are covered by the unit tests; here counts what
// only a real browser shows: the storage across a reload, the focus after a real key press and the
// layout.

test.describe('Notes', () => {
  test('A note is saved, survives a reload, follows the chosen order and is deleted', async ({
    app,
  }) => {
    await app.open();
    await app.openTab('Notizen');
    await expect(app.page.getByTestId('note-empty')).toBeVisible();

    await app.saveNote('Zettel', 'kurz');
    // Saving by the Enter key in the name field, as a form does it in a real browser.
    await app.page.getByTestId('note-text').fill('ein deutlich längerer Text');
    await app.page.getByTestId('note-name').fill('Brief');
    await app.page.getByTestId('note-name').press('Enter');
    await expect(app.noteNames()).toHaveText(['Brief', 'Zettel']);
    await expect(app.page.getByTestId('note-name')).toBeFocused();
    await expect(app.tab('Notizen')).toContainText('Gespeichert: 2');

    // IndexedDB keeps the notes across a reload.
    await app.page.reload();
    await app.openTab('Notizen');
    await expect(app.noteNames()).toHaveText(['Brief', 'Zettel']);

    await app.openTab('Übersicht');
    await app.page.getByRole('radio', { name: /Kürzeste/ }).click();
    await app.openTab('Notizen');
    await expect(app.noteNames()).toHaveText(['Zettel', 'Brief']);

    await app.page.getByRole('button', { name: 'Notiz Zettel löschen' }).click();
    await expect(app.noteNames()).toHaveText(['Brief']);
    await app.page.reload();
    await app.openTab('Notizen');
    await expect(app.noteNames()).toHaveText(['Brief']);
  });

  test('The selected tab merges into the frame, and the frame keeps to the window', async ({
    app,
  }) => {
    await app.open();
    // The tab selected at the start.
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
});
