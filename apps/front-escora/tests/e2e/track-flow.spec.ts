import { test, expect } from '@playwright/test';

test.describe('Tracking Flow: Consult Request', () => {
  test('should obtain real identifier and token from backend', async () => {
    // Step 1: Create a request via the real backend API
    const apiBaseUrl = 'http://localhost:3001/api/public';
    const formData = new FormData();
    formData.append('name', 'Track Test E2E');
    formData.append('email', 'tracktest@exemplo.com');
    formData.append('phone', '1198888-7777');
    formData.append('description', 'Teste de acompanhamento');

    const createResponse = await fetch(`${apiBaseUrl}/requests`, {
      method: 'POST',
      body: formData,
    });

    const createBody = await createResponse.json();
    const identifier = createBody.requestId;
    const token = createBody.consultationToken;

    // Assertions for creation
    expect(createBody.requestId).toBeTruthy();
    expect(createBody.consultationToken).toBeTruthy();

    // Store identifiers for use in other tests
    test.info().attach('identifier', { content: identifier });
    test.info().attach('token', { content: token });
  });
});