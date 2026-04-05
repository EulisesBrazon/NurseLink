import { test, expect } from '@playwright/test';

test.describe('E2E - Home', () => {
  test('home responds 200', async ({ request }) => {
    const res = await request.get('/');
    expect(res.status()).toBeGreaterThanOrEqual(200);
    expect(res.status()).toBeLessThan(400);
  });

  test('page renders body', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
  });
});
