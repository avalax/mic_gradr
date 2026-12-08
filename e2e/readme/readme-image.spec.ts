import { expect, test } from '../support/fixtures';

// Renders the picture at the top of the README with the real app (`npm run readme:image`): made-up
// content, never data of a real user. Render it again when the interface changes visibly.
test('README picture', async ({ app }) => {
  await app.open();
  await app.openTab('Notes');
  await app.saveNote('Shopping', 'Bread, milk, apples');
  await app.saveNote('Call', 'Ask about the delivery date');
  await app.saveNote('Idea', 'A dark appearance for the evening');
  await expect(app.noteNames()).toHaveCount(3);
  // The focus ring of the name field is no part of the picture.
  await app.page.locator('h1').click();
  await app.page.screenshot({ path: 'docs/preview.png' });
});
