// @ts-check
const { test, expect } = require('@playwright/test');
const { resetDb, login, registerMovement } = require('./helpers');

test.describe('Storico Movimenti (ES01–ES05)', () => {
    test.beforeAll(() => resetDb());

    /** Seed a movement via API */
    async function seedMovement(page, overrides = {}) {
        return registerMovement(page, {
            tipo: 'uscita',
            socio: 'Mario Rossi',
            categoriaSocioId: 1,
            righe: [{ variante_id: 2, quantita: 1, prezzo: 70, tassa_sociale: false }],
            ...overrides,
        });
    }

    test('ES01 — Movimenti raggruppati per data con separatore', async ({ page }) => {
        await login(page);

        // Create movements on two different dates
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        await seedMovement(page, { data: today });
        await seedMovement(page, { data: yesterday, socio: 'Luigi Verdi' });

        await page.goto('/#storico');
        await expect(page.locator('#page-storico')).toBeVisible({ timeout: 10000 });

        // Should have date separators
        const separators = page.locator('.date-separator');
        await expect(separators.first()).toBeVisible({ timeout: 5000 });
        expect(await separators.count()).toBeGreaterThanOrEqual(2);
    });

    test('ES02 — Card espandibile mostra righe', async ({ page }) => {
        await login(page);
        await seedMovement(page);

        await page.goto('/#storico');
        await expect(page.locator('#storico-list')).toBeVisible({ timeout: 10000 });

        // Click on first card to expand
        const card = page.locator('.mov-card').first();
        await card.locator('.mov-card-header').click();

        // Body should be visible with article details
        const body = card.locator('.mov-card-body');
        await expect(body).toBeVisible({ timeout: 3000 });
        await expect(body).toContainText('Maglia Test');
    });

    test('ES03 — Filtri funzionanti', async ({ page }) => {
        resetDb();
        await login(page);

        // Seed both uscita and entrata
        await seedMovement(page, { tipo: 'uscita', socio: 'Mario Rossi' });
        await seedMovement(page, {
            tipo: 'entrata',
            socio: '',
            righe: [{ variante_id: 6, quantita: 3, prezzo: 30, tassa_sociale: false }],
        });

        await page.goto('/#storico');
        await expect(page.locator('#page-storico')).toBeVisible({ timeout: 10000 });
        await expect(page.locator('#storico-list .mov-card')).toHaveCount(2, { timeout: 10000 });

        // Open filters
        const filterBtn = page.locator('button').filter({ hasText: 'Filtri' });
        await filterBtn.click();
        await page.waitForTimeout(500);

        // Filter by tipo 'uscita' — button inside filter panel (first .app-card)
        const filterPanel = page.locator('#page-storico .app-card').first();
        await expect(filterPanel).toBeVisible({ timeout: 3000 });
        const uscitaBtn = filterPanel.locator('button').filter({ hasText: 'uscita' });
        await uscitaBtn.click();
        await page.waitForTimeout(1000);

        // All visible movement cards should be uscita
        const badges = page.locator('#storico-list .badge-tipo');
        const count = await badges.count();
        expect(count).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await expect(badges.nth(i)).toContainText('uscita');
        }
    });

    test('ES04 — Modifica aggiorna campi testuali', async ({ page }) => {
        resetDb();
        await login(page);
        await seedMovement(page, { socio: 'Originale', note: 'Note originali' });

        await page.goto('/#storico');
        await expect(page.locator('#storico-list')).toBeVisible({ timeout: 10000 });

        // Expand first card and click edit
        const card = page.locator('.mov-card').first();
        await card.locator('.mov-card-header').click();
        await page.waitForTimeout(300);

        const editBtn = card.locator('button').filter({ hasText: 'Modifica' });
        await editBtn.click();

        // Bottom sheet should appear
        const sheet = page.locator('.bottom-sheet');
        await expect(sheet).toBeVisible({ timeout: 3000 });

        // Change socio and note
        const socioInput = sheet.locator('input').first();
        await socioInput.fill('Modificato');
        const noteInput = sheet.locator('input').nth(1);
        await noteInput.fill('Note modificate');

        // Save
        const saveBtn = sheet.locator('button').filter({ hasText: 'Salva' });
        await saveBtn.click();

        // Verify update
        await page.waitForTimeout(1000);
        await expect(page.locator('.mov-card').first()).toContainText('Modificato');
    });

    test('ES05 — Elimina richiede conferma e aggiorna giacenze', async ({ page }) => {
        resetDb();
        await login(page);

        // Seed: uscita Maglia S, qty=1 → stock goes from 5 to 4
        const movResult = await seedMovement(page, {
            righe: [{ variante_id: 2, quantita: 1, prezzo: 70, tassa_sociale: false }],
            force: true,
        });
        expect(movResult.status).toBe(201);

        // Verify stock is 4 — force page re-render
        await page.evaluate(async () => { await Magazzino.render(); });
        await expect(page.locator('#mag-list')).toBeVisible({ timeout: 10000 });
        await page.locator('#mag-list .app-card').first().waitFor({ state: 'visible', timeout: 10000 });
        const magliaCard = page.locator('.app-card').filter({ hasText: 'Maglia Test' }).first();
        const sBadge = magliaCard.locator('.size-badge').nth(1); // S is index 1 (after XS)
        await expect(sBadge).toContainText('4');

        // Go to storico, expand, delete
        await page.goto('/#storico');
        await expect(page.locator('#storico-list')).toBeVisible({ timeout: 10000 });

        const card = page.locator('.mov-card').first();
        await card.locator('.mov-card-header').click();
        await page.waitForTimeout(300);

        const delBtn = card.locator('button').filter({ hasText: 'Elimina' });
        await delBtn.click();

        // Confirm dialog
        const confirmSheet = page.locator('.bottom-sheet').filter({ hasText: 'Elimina movimento' });
        await expect(confirmSheet).toBeVisible({ timeout: 3000 });

        const confirmDelBtn = confirmSheet.locator('button').filter({ hasText: 'Elimina' });
        await confirmDelBtn.click();

        // Stock should return to 5
        await page.waitForTimeout(1000);
        await page.goto('/#magazzino');
        await expect(page.locator('#mag-list')).toBeVisible({ timeout: 10000 });
        const updatedCard = page.locator('.app-card').filter({ hasText: 'Maglia Test' }).first();
        const updatedBadge = updatedCard.locator('.size-badge').nth(1); // S is index 1
        await expect(updatedBadge).toContainText('5');
    });
});
