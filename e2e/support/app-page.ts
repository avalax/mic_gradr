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

  // Sets the length of each recording in the settings and closes them again.
  async chooseRecordingSeconds(label: string): Promise<void> {
    await this.page.getByTestId('settings-button').click();
    await this.page.getByTestId('section-recording').click();
    await this.page.getByTestId('recording-options').getByRole('radio', { name: label }).click();
    await this.page.keyboard.press('Escape');
    await expect(this.page.getByTestId('settings-panel')).toBeHidden();
  }

  // The tile of a loudness of the round on the tab "Adjust level": quiet, usual or loud.
  tile(loudness: Loudness): Locator {
    return this.page.getByTestId(`tile-${loudness}`);
  }

  // Records the chosen loudness and waits until the recording is done: its tile then shows it, or,
  // after the last recording of the round, the result has taken the place of the tiles.
  async record(loudness: Loudness): Promise<void> {
    await expect(this.tile(loudness)).toHaveAttribute('aria-checked', 'true');
    await this.page.getByTestId(`record-${loudness}`).click();
    await expect(this.tile(loudness)).toHaveAttribute('data-state', 'recording');
    await expect(
      this.page.locator(`[data-testid="tile-${loudness}"]:not([data-state="done"])`),
    ).toHaveCount(0);
  }
}

export type Loudness = 'quiet' | 'usual' | 'loud';
