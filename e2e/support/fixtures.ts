import { expect, test as base } from '@playwright/test';

import { AppPage } from './app-page';

interface Fixtures {
  app: AppPage;
}

export const test = base.extend<Fixtures>({
  app: async ({ page }, use) => {
    // Every unhandled error of the page fails the test (no silent white screen).
    const errors: string[] = [];
    page.on('pageerror', (error) => {
      errors.push(error.message);
    });
    await use(new AppPage(page));
    expect(errors, 'unhandled errors in the page').toEqual([]);
  },
});

export { expect } from '@playwright/test';
