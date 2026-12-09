import { test, expect } from '@playwright/test';
import path from 'path';

const pdfPath = path.resolve(__dirname, '../../tests/fixtures/sample.pdf');
const pngPath = path.resolve(__dirname, '../../tests/fixtures/sample.png');

test.describe('Customer Flow: Create Request', () => {
  test('should create a request via the real backend API', async ({ page }) => {
    // Navigate to the creation page to set context/session cookies if needed
    await page.goto('/customer/new', { waitUntil: 'networkidle' });

    // Directly call the real backend API to create a request
    // The backend expects multipart/form-data (handles file uploads and fields)
    const apiBaseUrl = 'http://localhost:3001/api/public';
    const formData = new FormData();
    formData.append('name', 'Test Request E2E');
    formData.append('email', 'teste.e2e@exemplo.com');
    formData.append('phone', '1199999-8888');
    formData.append('description', 'Descrição do teste e2e');

    const response = await fetch(`${apiBaseUrl}/requests`, {
      method: 'POST',
      body: formData,
    });

    const responseBody = await response.json();

    // Assertions - API response fields
    expect(response.ok).toBeTruthy();
    expect(responseBody.requestId).toBeTruthy();
    expect(responseBody.consultationToken).toBeTruthy();

    // Capture identifier and token
    const identifier = responseBody.requestId;
    const token = responseBody.consultationToken;

    // Store for use in other tests
    test.info().attach('identifier', { content: identifier });
    test.info().attach('token', { content: token });
  });
});