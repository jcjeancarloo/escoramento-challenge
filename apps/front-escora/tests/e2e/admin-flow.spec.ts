import { test, expect } from '@playwright/test';

test.describe('Admin Flow: Request Management', () => {
  test('should login with real credentials and access overview', async ({ page }) => {
    // 1. Login
    await page.goto('/admin/login', { waitUntil: 'networkidle' });

    // Set credentials using evaluate (admin form has dynamic attribute rendering)
    await page.evaluate((args) => {
      const { email, password } = args;
      // @ts-ignore
      const form = document.querySelector('form') as HTMLFormElement;
      if (!form) return;

      const inputs = form.querySelectorAll('input');
      if (inputs.length > 0) inputs[0].value = email;
      if (inputs.length > 1) inputs[1].value = password;

      form.requestSubmit();
    }, { email: process.env.E2E_ADMIN_EMAIL || '', password: process.env.E2E_ADMIN_PASSWORD || '' });

    // Wait for session establishment
    await page.waitForLoadState('networkidle');

    // 2. Verify protected route access
    await page.goto('/admin/overview');
    await expect(page.locator('text=Visão Geral')).toBeVisible();

    // Confirmation that the admin session is active with real backend data
    test.info().attach('login', { content: 'success' });
  });
});