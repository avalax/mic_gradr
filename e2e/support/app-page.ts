import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

// Page object of the app: wraps operating and reading the interface for the acceptance tests.
export class AppPage {
  readonly noteList: Locator;

  constructor(readonly page: Page) {
    this.noteList = page.getByTestId('note-list');
  }

  async open(): Promise<void> {
    await this.page.goto('/');
  }

  tab(name: string): Locator {
    return this.page.getByRole('tab', { name, exact: true });
  }

  async openTab(name: string): Promise<void> {
    await this.tab(name).click();
    await expect(this.tab(name)).toHaveAttribute('aria-selected', 'true');
  }

  // Fills the form and saves; the note then shows in the list.
  async saveNote(name: string, text: string): Promise<void> {
    await this.page.getByTestId('note-name').fill(name);
    await this.page.getByTestId('note-text').fill(text);
    await this.page.getByTestId('note-save').click();
    await expect(this.noteList).toContainText(name);
  }

  // The names of the notes in the order of the list.
  noteNames(): Locator {
    return this.noteList.locator('li p:first-child');
  }
}
