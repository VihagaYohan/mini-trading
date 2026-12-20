import { expect, test } from '@playwright/test';

import { mockMarketApi } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => window.localStorage.clear());
  await mockMarketApi(page);
});

test('moves from markets to detail, saves a stock, and finds it in watchlist', async ({ page }) => {
  await page.goto('/markets');

  await expect(page.getByRole('heading', { name: 'Markets', exact: true })).toBeVisible();
  const appleRow = page.getByTestId('market-row-AAPL');
  await expect(appleRow).toBeVisible();
  await appleRow.getByRole('link').click();

  await expect(page).toHaveURL(/\/markets\/AAPL$/);
  await expect(page.getByTestId('stock-header')).toBeVisible();
  // On a computer the star sits in the card's toolbar, as in the design.
  await page
    .getByRole('region', { name: 'Stock details' })
    .getByRole('button', { name: 'AAPL in watchlist', exact: true })
    .click();

  await page.getByTestId('stock-open-full-page').click();
  await expect(page).toHaveURL(/\/stocks\/AAPL$/);
  await expect(page.getByRole('heading', { name: 'Markets / AAPL' })).toBeVisible();

  await page.getByRole('link', { name: 'Watchlist', exact: true }).click();

  await expect(page).toHaveURL(/\/watchlist$/);
  await expect(page.getByRole('heading', { name: 'Watchlist', exact: true })).toBeVisible();
  await expect(page.getByTestId('market-row-AAPL')).toBeVisible();
});
