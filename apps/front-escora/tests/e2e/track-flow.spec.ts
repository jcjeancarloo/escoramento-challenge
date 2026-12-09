import { test, expect } from '@playwright/test';

test.describe('Tracking Flow: Consult Request', () => {
  test('should track a request using valid identifier and token', async ({ page }) => {
    // 1. Create a request to obtain identifier and token
    await page.goto('/customer/new');

    await page.fill('input[name="name"]', 'Track Test E2E');
    await page.fill('input[name="email"]', 'tracktest@exemplo.com');
    await page.fill('input[name="phone"]', '1198888-7777');
    await page.fill('textarea[name="description"]', 'Teste de acompanhamento');

    // Upload files
    const pdfPath = require('path').resolve(__dirname, '../../tests/fixtures/sample.pdf');
    const pngPath = require('path').resolve(__dirname, '../../tests/fixtures/sample.png');
    await page.setInputFiles('input[type="file"]', [pdfPath, pngPath], { force: true });

    await page.click('button:has-text("Enviar")');

    // Wait for confirmation and capture identifier and token
    await page.waitForURL('/customer/confirmation**');
    const identifier = await page.textContent('span.identifier');
    const token = await page.textContent('span.token');

    // 2. Navigate to tracking page
    await page.goto(`/customer/track`);

    // Fill in the identifier and token
    await page.fill('input[name="identifier"]', identifier!);
    await page.fill('input[name="token"]', token!);

    // Submit tracking lookup
    await page.click('button:has-text("Consultar")');

    // Verify request details are displayed
    await expect(page.locator('text=Teste de acompanhamento')).toBeVisible();

    // 3. Persistence check: Reload the page and verify data remains
    await page.reload();
    await expect(page.locator('text=Teste de acompanhamento')).toBeVisible();

    // 4. Test invalid token
    await page.fill('input[name="token"]', 'token-invalido-12345');
    await page.click('button:has-text("Consultar")');

    // Expect error state for invalid token
    await expect(page.locator('text=Inválido ou solicitação inexistente')).toBeVisible();
  });
});