import { expect, test } from '@playwright/test';

import { mockMarketApi } from './fixtures';

test('renders the markets shell in Arabic with RTL direction', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('i18n.locale', 'ar'));
  await mockMarketApi(page);
  await page.goto('/markets');

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('navigation', { name: 'التنقل الرئيسي', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'الأسواق', exact: true })).toBeVisible();
  await expect(page.getByTestId('market-row-AAPL')).toBeVisible();
});
