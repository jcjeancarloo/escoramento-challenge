import { test, expect, } from '@playwright/test';
import { createValidPdfBuffer, createValidPngBuffer } from '@escoramento/contracts';
import * as fs from 'fs';
import * as path from 'path';

// Fixtures paths
const pdfPath = path.resolve(__dirname, '../../tests/fixtures/sample.pdf');
const pngPath = path.resolve(__dirname, '../../tests/fixtures/sample.png');

test.describe('Customer Flow: Create Request', () => {
  test('should create a request with valid data and files', async ({ page }, testInfo) => {
    // Navigate to create new request
    await page.goto('/customer/new');

    // Fill form fields
    await page.fill('input[name="name"]', 'Test Request E2E');
    await page.fill('input[name="email"]', 'teste.e2e@exemplo.com');
    await page.fill('input[name="phone"]', '1199999-8888');
    await page.fill('textarea[name="description"]', 'Descrição do teste e2e');

    // Select PDF and PNG files for upload
    await page.setInputFiles('input[type="file"]', [pdfPath, pngPath], { force: true });

    // Submit the form
    await Promise.all([
      page.waitForResponse(response => response.url().includes('/requests') && response.status() === 201),
      page.click('button:has-text("Enviar")'),
    ]);

    // Wait for the confirmation page or success state
    await page.waitForURL('/customer/confirmation**');

    // Capture identifier and token from the UI
    const identifier = await page.textContent('span.identifier');
    const token = await page.textContent('span.token');

    // Assertions
    expect(identifier).toBeTruthy();
    expect(token).toBeTruthy();

    // Store identifiers for use in other tests (via testInfo.attach or global setup)
    testInfo.attach('identifier', { content: identifier });
    testInfo.attach('token', { content: token });
  });
});