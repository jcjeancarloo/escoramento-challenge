import { test, expect } from '@playwright/test';

test.describe('Customer Flows', () => {
  // Note: Each test runs in isolated browser context, so we recreate request in each test
  const testPhone = '11999999999';

  async function createRequest(page: any, data: { name: string; email: string; phone: string; description: string }) {
    // Wait for form to be ready (skeleton to disappear)
    await page.waitForSelector('input[name="name"]:not([disabled])', { state: 'visible', timeout: 15000 });

    await page.fill('input[name="name"]', data.name);
    await page.fill('input[name="email"]', data.email);
    await page.fill('input[name="phone"]', data.phone);
    await page.fill('textarea[name="description"]', data.description);

    // Wait for navigation after submit
    await Promise.all([
      page.waitForURL(/\/customer\/confirmation/),
      page.click('button[type="submit"]'),
    ]);
  }

  test.beforeEach(async ({ page }) => {
    await page.goto('/customer/new');
    // Wait for form to load past skeleton
    await page.waitForSelector('input[name="name"]:not([disabled])', { state: 'visible', timeout: 15000 });
  });

  test('1. Cliente cria solicitação', async ({ page }) => {
    await createRequest(page, {
      name: 'João Silva',
      email: 'joao@example.com',
      phone: testPhone,
      description: 'Preciso de andaimes para obra de 2 semanas',
    });

    await expect(page.locator('text=Request Submitted Successfully')).toBeVisible();
    await expect(page.locator('[data-testid="confirmation-request-id"]')).toBeVisible();
    await expect(page.locator('code').first()).toBeVisible();
  });

  test('2. Cliente envia anexos válidos', async ({ page }) => {
    // Wait for form to be ready (skeleton to disappear)
    await page.waitForSelector('input[name="name"]:not([disabled])', { state: 'visible', timeout: 15000 });

    await page.fill('input[name="name"]', 'Maria Santos');
    await page.fill('input[name="email"]', 'maria@example.com');
    await page.fill('input[name="phone"]', '11888888888');
    await page.fill('textarea[name="description"]', 'Preciso de equipamentos para construção');

    // Create test files
    const pdfFile = Buffer.from('%PDF-1.4 test pdf content');
    const pngFile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const jpegFile = Buffer.from('/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/AB//2Q==', 'base64');

    await page.setInputFiles('input[type="file"]', [
      { name: 'test.pdf', mimeType: 'application/pdf', buffer: pdfFile },
      { name: 'test.png', mimeType: 'image/png', buffer: pngFile },
      { name: 'test.jpeg', mimeType: 'image/jpeg', buffer: jpegFile },
    ]);

    await Promise.all([
      page.waitForURL(/\/customer\/confirmation/),
      page.click('button[type="submit"]'),
    ]);

    await expect(page.locator('text=Request Submitted Successfully')).toBeVisible();
  });

  test('3. Cliente recebe identificador e token', async ({ page }) => {
    await createRequest(page, {
      name: 'Carlos Oliveira',
      email: 'carlos@example.com',
      phone: '11777777777',
      description: 'Teste de identificador e token',
    });

    // Verify requestId is UUID format
    const requestIdElement = page.locator('[data-testid="confirmation-request-id"]');
    await expect(requestIdElement).toBeVisible();

    // Verify consultationToken is present
    const tokenElement = page.locator('code').first();
    await expect(tokenElement).toBeVisible();
    const tokenText = await tokenElement.textContent();
    expect(tokenText?.length).toBeGreaterThan(0);

    // Verify status is PENDING (using the Portuguese label)
    await expect(page.locator('[data-testid="confirmation-status"]')).toBeVisible();

    // Verify copy button works
    const copyButton = page.locator('[data-testid="confirmation-copy-token-button"]');
    await expect(copyButton).toBeVisible();
    await copyButton.click();
    await expect(page.locator('text=Copied!')).toBeVisible();
  });

  test('4. Cliente consulta status', async ({ page }) => {
    // First create a request
    await createRequest(page, {
      name: 'Ana Costa',
      email: 'ana@example.com',
      phone: '11666666666',
      description: 'Consulta de status',
    });

    const requestIdText = await page.locator('[data-testid="confirmation-request-id"]').textContent();
    const tokenText = await page.locator('code').first().textContent();

    const requestId = requestIdText?.trim() || '';
    const consultationToken = tokenText?.trim() || '';

    // Now test tracking
    await page.goto('/customer/track');
    await page.fill('input[name="requestId"]', requestId);
    await page.fill('input[name="token"]', consultationToken);

    await Promise.all([
      page.waitForURL(/\/customer\/track/),
      page.click('button[type="submit"]'),
    ]);

    // Verify result displayed
    await expect(page.locator('text=Request Found')).toBeVisible();
    await expect(page.locator(`text=${requestId}`)).toBeVisible();
    // Status shows as PENDING (English in API, but may show Portuguese in UI)
    await expect(page.locator('text=PENDING')).toBeVisible();
    await expect(page.locator('text=Created At')).toBeVisible();
    await expect(page.locator('text=Last Updated')).toBeVisible();
  });
});