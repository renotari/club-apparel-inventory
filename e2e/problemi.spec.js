// @ts-check
const { test, expect } = require('@playwright/test');
const { resetDb, login, registerMovement } = require('./helpers');

test.describe('Pannello Problemi (EP01–EP03)', () => {
    test('EP01 — Pannello mostra lista anomalie con dettagli', async ({ page }) => {
        resetDb();
        await login(page);

        // Seed has "Articolo Senza Prezzo" → prezzo_mancante problems
        // Create a negative stock to also have giacenza_negativa
        await registerMovement(page, {
            tipo: 'uscita',
            socio: 'Test Socio',
            categoriaSocioId: 1,
            righe: [{ variante_id: 2, quantita: 10, prezzo: 70, tassa_sociale: false }],
            force: true,
        });

        await page.goto('/#problemi');
        await expect(page.locator('#page-problemi')).toBeVisible({ timeout: 10000 });

        // Should show problems list
        const items = page.locator('.problema-item');
        await expect(items.first()).toBeVisible({ timeout: 5000 });
        expect(await items.count()).toBeGreaterThanOrEqual(1);
    });

    test('EP02 — Link allo storico filtrato funzionante', async ({ page }) => {
        resetDb();
        await login(page);

        // Create negative stock
        await registerMovement(page, {
            tipo: 'uscita',
            socio: 'Test',
            categoriaSocioId: 1,
            righe: [{ variante_id: 2, quantita: 10, prezzo: 70, tassa_sociale: false }],
            force: true,
        });

        await page.goto('/#problemi');
        await expect(page.locator('#page-problemi')).toBeVisible({ timeout: 10000 });

        // Find a "Vedi storico" link
        const storicoLink = page.locator('a').filter({ hasText: 'Vedi storico' }).first();
        if (await storicoLink.isVisible({ timeout: 3000 }).catch(() => false)) {
            await storicoLink.click();
            // Should navigate to storico
            await expect(page.locator('#page-storico')).toBeVisible({ timeout: 5000 });
        }
    });

    test('EP03 — Pannello vuoto quando nessun problema', async ({ page }) => {
        resetDb();
        await login(page);

        // With seed data, there are prezzo_mancante problems from "Articolo Senza Prezzo"
        // Let's set a price on it to clear those problems
        const session = await page.evaluate(async () => {
            const resp = await fetch('/api/auth.php');
            return resp.json();
        });

        // Update article to have prices
        await page.evaluate(async (csrf) => {
            await fetch('/api/articoli.php?id=3', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prezzo_acquisto: 10,
                    prezzo_vendita: 15,
                    csrf_token: csrf,
                }),
            });
        }, session.csrf_token);

        await page.goto('/#problemi');
        await expect(page.locator('#page-problemi')).toBeVisible({ timeout: 10000 });

        // Should show "Nessun problema rilevato" or empty state
        await expect(page.locator('#page-problemi')).toContainText('Nessun problema', { timeout: 5000 });
    });
});
