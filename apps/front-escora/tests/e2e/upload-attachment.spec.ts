import { test, expect } from '@playwright/test';

test.describe('Upload & Attachments', () => {
  test('should validate file types: only PDF, PNG, JPEG allowed', async ({ page }) => {
    const apiBaseUrl = 'http://localhost:3001/api/public';

    // Test with invalid file type (txt)
    const formDataInvalid = new FormData();
    formDataInvalid.append('name', 'Invalid Type Test');
    formDataInvalid.append('email', 'invalid@test.com');
    formDataInvalid.append('phone', '1199999-8888');
    formDataInvalid.append('description', 'Test');
    formDataInvalid.append('file', new File(['test'], 'test.txt', { type: 'text/plain' }));

    const response = await fetch(`${apiBaseUrl}/requests`, {
      method: 'POST',
      body: formDataInvalid,
    });

    // Expect validation error for invalid file type
    expect(response.status).toBeLessThan(500);
    const body = await response.json();
    expect(body.message).toContain('file') || expect(body.message).toContain('type');
  });
});