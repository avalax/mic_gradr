import { readFileSync } from 'node:fs';

import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

// Page object of the app: wraps operating and reading the interface for the acceptance tests.
export class AppPage {
  readonly measureToggle: Locator;
  readonly verdict: Locator;
  // The title of the instruction under the meter of the tab "Adjust level".
  readonly instruction: Locator;

  constructor(readonly page: Page) {
    this.measureToggle = page.getByTestId('measure-toggle');
    this.verdict = page.getByTestId('verdict');
    this.instruction = page.getByTestId('instruction-title');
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

  // Clicks a button that downloads a file and returns the file name and content.
  async download(trigger: Locator): Promise<{ fileName: string; text: string }> {
    const [download] = await Promise.all([this.page.waitForEvent('download'), trigger.click()]);
    return {
      fileName: download.suggestedFilename(),
      text: readFileSync(await download.path(), 'utf8'),
    };
  }

  // Loads a project file via the tab "Profil".
  async loadProject(text: string, name: string): Promise<void> {
    await this.openTab('Profil');
    await this.page.getByTestId('project-file').setInputFiles({
      name,
      mimeType: 'application/json',
      buffer: Buffer.from(text),
    });
  }

  // Starts the measurement; the switch then offers to stop it.
  async startMeasurement(): Promise<void> {
    await this.measureToggle.click();
    await expect(this.measureToggle).toHaveText('Messung beenden');
  }
}
