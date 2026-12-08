import { test, expect } from '@playwright/test';

test.describe('Admin Flows', () => {
  const adminEmail = 'admin@escoramento.local';
  const adminPassword = 'admin123';

  async function loginAsAdmin(page: any) {
    await page.goto('/admin/login');
    await page.fill('input[name="email"]', adminEmail);
    await page.fill('input[name="password"]', adminPassword);
    await Promise.all([
      page.waitForURL(/\/admin\/requests/),
      page.click('button[type="submit"]'),
    ]);
  }

  // Helper to create a request via UI and return requestId
  async function createRequestViaUI(page: any, status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'CANCELLED' = 'PENDING'): Promise<string> {
    await page.goto('/customer/new');
    await page.waitForSelector('input[name="name"]:not([disabled])', { state: 'visible', timeout: 15000 });

    await page.fill('input[name="name"]', 'Test User');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="phone"]', '11999999999');
    await page.fill('textarea[name="description"]', 'Test request for admin flow');

    await Promise.all([
      page.waitForURL(/\/customer\/confirmation/),
      page.click('button[type="submit"]'),
    ]);

    const requestIdText = await page.locator('[data-testid="confirmation-request-id"]').textContent();
    const requestId = requestIdText?.trim() || '';

    if (status !== 'PENDING') {
      // Login as admin to change status
      await loginAsAdmin(page);
      // Navigate to detail and change status
      await page.goto(`/admin/requests/${requestId}`);
      await page.click('button:has-text("Change Status")');

      if (status === 'UNDER_REVIEW') {
        await page.selectOption('select', 'UNDER_REVIEW');
        await page.click('button:has-text("Change Status")');
      } else if (status === 'APPROVED') {
        // Need to go through UNDER_REVIEW first
        await page.selectOption('select', 'UNDER_REVIEW');
        await page.click('button:has-text("Change Status")');
        await page.click('button:has-text("Change Status")');
        await page.selectOption('select', 'APPROVED');
        await page.click('button:has-text("Change Status")');
      } else if (status === 'CANCELLED') {
        // From PENDING directly to CANCELLED
        await page.selectOption('select', 'CANCELLED');
        await page.click('button:has-text("Change Status")');
      }
      // Go back to list
      await page.goto('/admin/requests');
    }
    return requestId;
  }

  test('5. Usuário não autorizado não acessa área admin', async ({ page }) => {
    // Try to access admin requests without login
    await page.goto('/admin/requests');

    // Should redirect to login
    await expect(page).toHaveURL(/\/admin\/login/);

    // Try to access specific request detail
    await page.goto('/admin/requests/123e4567-e89b-12d3-a456-426614174000');
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('6. Administrador realiza login', async ({ page }) => {
    await loginAsAdmin(page);

    // Verify refreshToken cookie is set (HttpOnly)
    const cookies = await page.context().cookies();
    const refreshTokenCookie = cookies.find(c => c.name === 'refreshToken');
    expect(refreshTokenCookie).toBeTruthy();
    expect(refreshTokenCookie?.httpOnly).toBe(true);
  });

  test('7. Administrador visualiza solicitações', async ({ page }) => {
    await loginAsAdmin(page);

    // Verify table columns or empty state
    // Check if table exists (has data) or empty state message
    const tableHeader = page.locator('th:has-text("ID")');
    const emptyState = page.locator('text=No requests found');

    // Wait for either table or empty state
    await Promise.race([
      tableHeader.waitFor({ state: 'visible', timeout: 10000 }),
      emptyState.waitFor({ state: 'visible', timeout: 10000 }),
    ]);

    // If table is visible, verify columns
    if (await tableHeader.isVisible()) {
      await expect(page.locator('th:has-text("Customer")')).toBeVisible();
      await expect(page.locator('th:has-text("Email")')).toBeVisible();
      await expect(page.locator('th:has-text("Status")')).toBeVisible();
      await expect(page.locator('th:has-text("Attachments")')).toBeVisible();
      await expect(page.locator('th:has-text("Created")')).toBeVisible();
      await expect(page.locator('th:has-text("Updated")')).toBeVisible();
      await expect(page.locator('th:has-text("Actions")')).toBeVisible();

      // Verify pagination exists (if there are enough items)
      const pagination = page.locator('div[role="navigation"][aria-label="Pagination"]');
      await expect(pagination).toBeVisible();
    }

    // Verify status filter
    await expect(page.locator('select')).toBeVisible();
  });

  test('8. Administrador altera status respeitando regras', async ({ page }) => {
    // Create a PENDING request for this test
    const requestId = await createRequestViaUI(page, 'PENDING');

    await loginAsAdmin(page);

    // Navigate to the request detail
    await page.goto(`/admin/requests/${requestId}`);
    await expect(page).toHaveURL(/\/admin\/requests\/[0-9a-f-]+/);
    // Use more specific locator for status badge to avoid strict mode violation
    await expect(page.locator('[data-testid="status-badge"]').first()).toHaveText('Pendente');

    // Click Change Status button to open modal
    await page.click('button:has-text("Change Status")');

    // Wait for modal to appear
    await page.waitForSelector('div[role="dialog"]', { state: 'visible', timeout: 5000 });

    // Select UNDER_REVIEW in the modal
    await page.selectOption('select', 'UNDER_REVIEW');
    // Click the confirm button in the modal (the second "Change Status" button - primary)
    await page.locator('button:has-text("Change Status")').last().click();

    // Wait for status to update
    await page.waitForTimeout(1000);

    // Verify status updated to EM ANÁLISE - use data-testid to avoid finding the select option
    await expect(page.locator('[data-testid="status-badge"]').first()).toHaveText('Em Análise');

    // Try to go back to PENDENTE - should fail
    await page.click('button:has-text("Change Status")');
    // Wait for modal to appear
    await page.waitForSelector('div[role="dialog"]', { state: 'visible', timeout: 5000 });
    // PENDENTE should not be in valid transitions from EM ANÁLISE
    await expect(page.locator('select option[value="PENDING"]')).toHaveCount(0);

    // Select APROVADO
    await page.selectOption('select', 'APPROVED');
    // Click the confirm button in the modal
    await page.locator('button:has-text("Change Status")').last().click();

    // Wait for status to update
    await page.waitForTimeout(1000);

    // Verify status updated to APROVADO
    await expect(page.locator('[data-testid="status-badge"]').first()).toHaveText('Aprovado');

    // Try to change status from APROVADO - should fail (terminal state)
    await expect(page.locator('button:has-text("Change Status")')).not.toBeVisible();
  });

  test('9. Transições inválidas são rejeitadas', async ({ page }) => {
    test.setTimeout(60000);
    // Create 3 PENDING requests first (fast - just customer form)
    const requestIds: string[] = [];
    for (let i = 0; i < 3; i++) {
      const requestId = await createRequestViaUI(page, 'PENDING');
      requestIds.push(requestId);
    }
    const [approvedRequestId, cancelledRequestId, pendingRequestId] = requestIds;

    // Login as admin ONCE
    await loginAsAdmin(page);

    // Change first request to APPROVED (PENDING -> UNDER_REVIEW -> APPROVED)
    await page.goto(`/admin/requests/${approvedRequestId}`);
    await page.click('button:has-text("Change Status")');
    await page.waitForSelector('div[role="dialog"]', { state: 'visible', timeout: 5000 });
    await page.selectOption('select', 'UNDER_REVIEW');
    await page.locator('button:has-text("Change Status")').last().click();
    await page.waitForTimeout(500);
    await page.click('button:has-text("Change Status")');
    await page.waitForSelector('div[role="dialog"]', { state: 'visible', timeout: 5000 });
    await page.selectOption('select', 'APPROVED');
    await page.locator('button:has-text("Change Status")').last().click();
    await page.waitForTimeout(500);

    // Change second request to CANCELLED (PENDING -> CANCELLED)
    await page.goto(`/admin/requests/${cancelledRequestId}`);
    await page.click('button:has-text("Change Status")');
    await page.waitForSelector('div[role="dialog"]', { state: 'visible', timeout: 5000 });
    await page.selectOption('select', 'CANCELLED');
    await page.locator('button:has-text("Change Status")').last().click();
    await page.waitForTimeout(500);

    // Third request stays PENDING (pendingRequestId)

    // Test APROVADO -> any (should fail - terminal state)
    await page.goto(`/admin/requests/${approvedRequestId}`);
    await expect(page.locator('[data-testid="status-badge"]').first()).toHaveText('Aprovado');
    await expect(page.locator('button:has-text("Change Status")')).not.toBeVisible();

    // Test CANCELADO -> any (should fail - terminal state)
    await page.goto(`/admin/requests/${cancelledRequestId}`);
    await expect(page.locator('[data-testid="status-badge"]').first()).toHaveText('Cancelado');
    await expect(page.locator('button:has-text("Change Status")')).not.toBeVisible();

    // Test PENDENTE -> APROVADO directly (should fail - invalid transition)
    await page.goto(`/admin/requests/${pendingRequestId}`);
    await expect(page.locator('[data-testid="status-badge"]').first()).toHaveText('Pendente');

    await page.click('button:has-text("Change Status")');
    await page.waitForSelector('div[role="dialog"]', { state: 'visible', timeout: 5000 });
    // APROVADO should not be in valid transitions from PENDENTE
    await expect(page.locator('select option[value="APPROVED"]')).toHaveCount(0);

    // Only EM ANÁLISE and CANCELADO should be available (check they exist in the select)
    await expect(page.locator('select option[value="UNDER_REVIEW"]')).toHaveCount(1);
    await expect(page.locator('select option[value="CANCELLED"]')).toHaveCount(1);
  });
});