// @ts-check
const { test, expect } = require('@playwright/test');
const { resetDb, login, registerMovement } = require('./helpers');

test.describe('Schermata Magazzino (EM01–EM06)', () => {
    test.beforeAll(() => resetDb());

    test('EM01 — Semaforo giacenze visualizzato correttamente', async ({ page }) => {
        await login(page);
        const list = page.locator('#mag-list');
        await expect(list.locator('.app-card').first()).toBeVisible({ timeout: 10000 });

        // Maglia Test: XS=0(red), S=5(green), M=3(green), L=1(yellow), XL=0(red)
        const magliaCard = list.locator('.app-card').first();
        await expect(magliaCard).toContainText('Maglia Test');

        // S=5 → green (use exact text match via nth to skip XS)
        const badges = magliaCard.locator('.size-badge');
        // Badge order: XS, S, M, L, XL
        // Index 0=XS(red), 1=S(green), 2=M(green), 3=L(yellow), 4=XL(red)
        await expect(badges.nth(0)).toHaveClass(/semaforo-red/);    // XS=0
        await expect(badges.nth(1)).toHaveClass(/semaforo-green/);  // S=5
        await expect(badges.nth(2)).toHaveClass(/semaforo-green/);  // M=3
        await expect(badges.nth(3)).toHaveClass(/semaforo-yellow/); // L=1
        await expect(badges.nth(4)).toHaveClass(/semaforo-red/);    // XL=0
    });

    test('EM02 — Articoli nell\'ordine configurato', async ({ page }) => {
        await login(page);
        const list = page.locator('#mag-list');
        await expect(list.locator('.app-card').first()).toBeVisible({ timeout: 10000 });

        const cards = list.locator('.app-card');
        const texts = await cards.allTextContents();
        const magliaIdx = texts.findIndex(t => t.includes('Maglia Test'));
        const guantiIdx = texts.findIndex(t => t.includes('Guanti Test'));
        expect(magliaIdx).toBeLessThan(guantiIdx);
    });

    test('EM03 — Ricerca filtra articoli in tempo reale', async ({ page }) => {
        await login(page);
        const list = page.locator('#mag-list');
        await expect(list.locator('.app-card').first()).toBeVisible({ timeout: 10000 });

        const search = page.locator('#mag-search');
        await search.fill('Maglia');
        await page.waitForTimeout(400);
        await expect(list).toContainText('Maglia Test');
        await expect(list).not.toContainText('Guanti Test');

        await search.fill('xyz');
        await page.waitForTimeout(400);
        await expect(list).toContainText('Nessun articolo trovato');
    });

    test('EM04 — Badge pannello problemi visibile con anomalie', async ({ page }) => {
        // Clean seed has no active problems (prezzo_mancante needs qty>0, but Senza Prezzo has 0)
        // Create a negative stock to trigger giacenza_negativa
        await login(page);

        await registerMovement(page, {
            tipo: 'uscita',
            socio: 'Test Socio',
            categoriaSocioId: 1,
            righe: [{ variante_id: 2, quantita: 10, prezzo: 70, tassa_sociale: false }],
            force: true,
        });

        // Trigger refreshProblemi via evaluate
        await page.evaluate(async () => {
            if (typeof App !== 'undefined') await App.refreshProblemi();
        });
        await page.waitForTimeout(1000);

        const badge = page.locator('#badge-problemi');
        await expect(badge).not.toHaveClass(/d-none/, { timeout: 5000 });
        const count = await badge.textContent();
        expect(parseInt(count)).toBeGreaterThan(0);
    });

    test('EM05 — Badge assente senza anomalie', async ({ page }) => {
        // Reset to clean state — no problems
        resetDb();
        await login(page);
        await page.waitForTimeout(2000);

        const badge = page.locator('#badge-problemi');
        await expect(badge).toHaveClass(/d-none/);
    });

    test('EM06 — Totale CHF visibile e corretto', async ({ page }) => {
        resetDb();
        await login(page);

        // Wait for the total to be populated (not just "-")
        const totalEl = page.locator('#mag-total-value');
        await expect(totalEl).not.toHaveText('-', { timeout: 10000 });

        const totalText = await totalEl.textContent();
        // Maglia: S(5)+M(3)+L(1) = 9 × 65(acquisto) = 585
        // Guanti: S(2) × 30 = 60
        // Total should be 645.00
        expect(totalText).toContain('645');
    });
});
