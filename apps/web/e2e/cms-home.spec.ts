import { expect, test } from '@playwright/test';

import { mockMarketApi } from './fixtures';

test('renders the server-driven home page and executes a CMS navigation action', async ({
  page,
}) => {
  await mockMarketApi(page);
  await page.goto('/');

  await expect(page.getByTestId('cms-page-home')).toBeVisible();
  // Home greets by the time of day; the CMS content follows.
  await expect(
    page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening)$/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'View markets' }).click();
  await expect(page).toHaveURL(/\/markets$/);
});
