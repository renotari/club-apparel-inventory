// @ts-check
const { test, expect } = require('@playwright/test');
const { resetDb, login } = require('./helpers');

test.describe('Autenticazione (EA01–EA04)', () => {
    test.beforeAll(() => resetDb());

    test('EA01 — Login riuscito reindirizza a Magazzino', async ({ page }) => {
        await page.goto('/');
        await expect(page.locator('#page-login')).toBeVisible();

        await page.locator('#login-username').fill('test_admin');
        await page.locator('#login-password').fill('test1234');
        await page.locator('#login-form button[type="submit"]').click();

        await expect(page.locator('#page-magazzino')).toBeVisible({ timeout: 10000 });
        await expect(page.locator('#navbar')).toBeVisible();
        // Tab bar is fixed at bottom — verify it's not hidden by d-none
        await expect(page.locator('#tab-bar')).not.toHaveClass(/d-none/);
    });

    test('EA02 — Login fallito mostra messaggio generico', async ({ page }) => {
        await page.goto('/');
        await page.locator('#login-username').fill('test_admin');
        await page.locator('#login-password').fill('wrongpassword');
        await page.locator('#login-form button[type="submit"]').click();

        await expect(page.locator('#login-error')).toBeVisible({ timeout: 5000 });
        const text = await page.locator('#login-error').textContent();
        // Should not distinguish between wrong username vs password
        expect(text).toBeTruthy();
        expect(text.toLowerCase()).not.toContain('username');
        expect(text.toLowerCase()).not.toContain('password');
    });

    test('EA03 — Sessione scaduta reindirizza con messaggio', async ({ page }) => {
        await login(page);
        await expect(page.locator('#page-magazzino')).toBeVisible();

        // Destroy session server-side
        await page.evaluate(async () => {
            await fetch('/api/auth.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'logout' }),
            });
        });

        // Next API call should trigger 401 → redirect to login
        await page.goto('/#magazzino');
        await page.reload();
        await expect(page.locator('#page-login')).toBeVisible({ timeout: 10000 });
    });

    test('EA04 — Logout funzionante', async ({ page }) => {
        await login(page);
        await expect(page.locator('#page-magazzino')).toBeVisible();

        await page.locator('#btn-logout').click();
        await expect(page.locator('#page-login')).toBeVisible({ timeout: 5000 });

        // Direct access to protected URL shows login
        await page.goto('/#magazzino');
        await page.reload();
        await expect(page.locator('#page-login')).toBeVisible({ timeout: 5000 });
    });
});
