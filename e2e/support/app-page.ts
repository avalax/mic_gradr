import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

// Page object of the app: wraps operating and reading the interface for the acceptance tests.
export class AppPage {
  readonly measureToggle: Locator;
  readonly verdict: Locator;

  constructor(readonly page: Page) {
    this.measureToggle = page.getByTestId('measure-toggle');
    this.verdict = page.getByTestId('verdict');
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

  // Starts the measurement; the switch then offers to stop it.
  async startMeasurement(): Promise<void> {
    await this.measureToggle.click();
    await expect(this.measureToggle).toHaveText('Messung beenden');
  }
}
