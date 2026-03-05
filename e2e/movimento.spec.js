// @ts-check
const { test, expect } = require('@playwright/test');
const { resetDb, login, registerMovement } = require('./helpers');

test.describe('Registra Movimento — Step 1 (EV01–EV08)', () => {
    test.beforeAll(() => resetDb());

    test('EV01 — Lista articoli nell\'ordine configurato', async ({ page }) => {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        // Articles should appear in ordine_visualizzazione order
        const artRows = page.locator('.art-row');
        await expect(artRows.first()).toBeVisible({ timeout: 5000 });
        const texts = await artRows.allTextContents();
        const magliaIdx = texts.findIndex(t => t.includes('Maglia Test'));
        const guantiIdx = texts.findIndex(t => t.includes('Guanti Test'));
        expect(magliaIdx).toBeLessThan(guantiIdx);
    });

    test('EV02 — Dropdown taglia si popola per ogni articolo', async ({ page }) => {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        // Find Maglia Test row and its size select
        const magliaRow = page.locator('.art-row').filter({ hasText: 'Maglia Test' }).first();
        const select = magliaRow.locator('select');
        await expect(select).toBeVisible();

        // Should have XS/S/M/L/XL options
        const options = select.locator('option');
        const optTexts = await options.allTextContents();
        expect(optTexts).toEqual(expect.arrayContaining(['S', 'M', 'L']));
    });

    test('EV03 — Articolo selezionato evidenziato visivamente', async ({ page }) => {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        // Select a size for Maglia Test
        const magliaRow = page.locator('.art-row').filter({ hasText: 'Maglia Test' }).first();
        const select = magliaRow.locator('select');
        // Pick 'S' (second option usually, first is placeholder)
        await select.selectOption({ label: 'S' });

        // Row should be highlighted (has 'selected' class or similar)
        await expect(magliaRow).toHaveClass(/selected/);

        // Summary should show count
        const summary = page.locator('.selection-summary, [class*="summary"]');
        await expect(summary).toContainText('1');
    });

    test('EV04 — Campi socio visibili solo per uscite', async ({ page }) => {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        // Default should be 'uscita' — socio fields visible
        const socioField = page.locator('#mov-socio, [id*="socio"]').first();

        // Switch to entrata
        const entrataBtn = page.locator('.tipo-toggle button, button').filter({ hasText: 'Entrata' });
        if (await entrataBtn.isVisible()) {
            await entrataBtn.click();
            // Socio field should be hidden
            await expect(socioField).toBeHidden({ timeout: 3000 });

            // Switch back to uscita
            const uscitaBtn = page.locator('.tipo-toggle button, button').filter({ hasText: 'Uscita' });
            await uscitaBtn.click();
            await expect(socioField).toBeVisible({ timeout: 3000 });
        }
    });

    test('EV05 — Pulsante Rivedi disabilitato senza selezioni', async ({ page }) => {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        const reviewBtn = page.locator('button').filter({ hasText: /Rivedi|Avanti/ });
        await expect(reviewBtn).toBeDisabled();
    });

    test('EV06 — Pulsante Rivedi disabilitato se uscita senza socio', async ({ page }) => {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        // Select an article
        const magliaRow = page.locator('.art-row').filter({ hasText: 'Maglia Test' }).first();
        await magliaRow.locator('select').selectOption({ label: 'S' });

        // Ensure socio is empty and tipo is uscita
        const reviewBtn = page.locator('button').filter({ hasText: /Rivedi|Avanti/ });
        await expect(reviewBtn).toBeDisabled();
    });

    test('EV07 — Pulsante Rivedi abilitato quando condizioni soddisfatte', async ({ page }) => {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        // Select article
        const magliaRow = page.locator('.art-row').filter({ hasText: 'Maglia Test' }).first();
        await magliaRow.locator('select').selectOption({ label: 'S' });

        // Fill socio
        const socioInput = page.locator('input[placeholder*="socio" i]').first();
        await socioInput.fill('Mario Rossi');

        const reviewBtn = page.locator('button').filter({ hasText: /Rivedi|Avanti/ });
        await expect(reviewBtn).toBeEnabled({ timeout: 3000 });
    });

    test('EV08 — Data futura non accettata', async ({ page }) => {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        const today = new Date().toISOString().split('T')[0];

        // The date input has max=today set via HTML5 attribute
        const dateInput = page.locator('input[type="date"]').first();
        const maxAttr = await dateInput.getAttribute('max');
        expect(maxAttr).toBe(today);

        // Also verify internal state caps future dates
        const internalDate = await page.evaluate(() => Movimento.data_movimento);
        expect(internalDate <= today).toBeTruthy();
    });
});

test.describe('Registra Movimento — Step 2 (EV09–EV15)', () => {
    test.beforeAll(() => resetDb());

    /** Navigate to step 2 with Maglia Test S selected */
    async function goToStep2(page, { socio = 'Mario Rossi', sizes = ['S'] } = {}) {
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        // Select article(s) FIRST (triggers re-render)
        for (const size of sizes) {
            const magliaRow = page.locator('.art-row').filter({ hasText: 'Maglia Test' }).first();
            await magliaRow.locator('select').selectOption({ label: size });
        }

        // Fill socio (debounced at 300ms)
        const socioInput = page.locator('input[placeholder*="socio" i]').first();
        await socioInput.fill(socio);
        await page.waitForTimeout(500); // wait for debounce + button update

        // Click review
        const reviewBtn = page.locator('#btn-review');
        await expect(reviewBtn).toBeEnabled({ timeout: 5000 });
        await reviewBtn.click();

        // Should be on step 2
        await expect(page.locator('button').filter({ hasText: /Registra|Conferma/ })).toBeVisible({ timeout: 5000 });
    }

    test('EV09 — Step 2 mostra riepilogo corretto', async ({ page }) => {
        await goToStep2(page);

        // Should show article name and size
        await expect(page.locator('#page-movimento')).toContainText('Maglia Test');
        await expect(page.locator('#page-movimento')).toContainText('S');
    });

    test('EV10 — Prezzi pre-compilati dall\'anagrafica', async ({ page }) => {
        await goToStep2(page);

        // Price input is the second number input (first is qty)
        const priceInput = page.locator('input[type="number"]').nth(1);
        const value = await priceInput.inputValue();
        expect(parseFloat(value)).toBe(70);
    });

    test('EV11 — Flag tassa_sociale azzera prezzo visivamente', async ({ page }) => {
        await goToStep2(page);

        // Find tassa_sociale checkbox
        const checkbox = page.locator('input[type="checkbox"]').first();
        await checkbox.check();

        // Price should become 0 and disabled (price is second number input)
        const priceInput = page.locator('input[type="number"]').nth(1);
        const value = await priceInput.inputValue();
        expect(parseFloat(value)).toBe(0);
        await expect(priceInput).toBeDisabled();
    });

    test('EV12 — Pulsante Modifica riporta allo step 1', async ({ page }) => {
        await goToStep2(page);

        const backBtn = page.locator('button').filter({ hasText: /Modifica|Indietro/ });
        await backBtn.click();

        // Should see the article list again (step 1)
        await expect(page.locator('.art-row').first()).toBeVisible({ timeout: 5000 });
        await page.waitForTimeout(500);
        // Selection should be intact — re-query after re-render
        const magliaRow = page.locator('.art-row').filter({ hasText: 'Maglia Test' }).first();
        await expect(magliaRow).toHaveClass(/selected/, { timeout: 3000 });
    });

    test('EV13 — Conferma registra movimento e aggiorna magazzino', async ({ page }) => {
        await goToStep2(page);

        const confirmBtn = page.locator('button').filter({ hasText: /Registra|Conferma/ });
        await confirmBtn.click();

        // Should redirect to magazzino or show success
        await page.waitForTimeout(2000);

        // Navigate to magazzino to verify stock
        await page.goto('/#magazzino');
        await expect(page.locator('#mag-list')).toBeVisible({ timeout: 10000 });

        // Maglia S was 5, uscita 1 → should be 4
        // Badge order: XS(0), S(1), M(2), L(3), XL(4)
        const magliaCard = page.locator('.app-card').filter({ hasText: 'Maglia Test' }).first();
        const sBadge = magliaCard.locator('.size-badge').nth(1); // S is index 1
        await expect(sBadge).toContainText('4');
    });

    test('EV14 — Dialog giacenza negativa nello step 2', async ({ page }) => {
        // Reset DB to get fresh stock
        resetDb();
        await login(page);
        await page.goto('/#movimento');
        await expect(page.locator('#page-movimento')).toBeVisible({ timeout: 10000 });

        // Guanti S has stock=2, try to uscita qty=5
        const guantiRow = page.locator('.art-row').filter({ hasText: 'Guanti Test' }).first();
        await guantiRow.locator('select').selectOption({ label: 'S' });

        const socioInput = page.locator('input[placeholder*="socio" i]').first();
        await socioInput.fill('Mario Rossi');
        await page.waitForTimeout(500);

        const reviewBtn = page.locator('#btn-review');
        await expect(reviewBtn).toBeEnabled({ timeout: 5000 });
        await reviewBtn.click();

        // In step 2, set qty to 5
        const qtyInput = page.locator('input[type="number"]').first();
        await qtyInput.fill('5');

        // Click confirm
        const confirmBtn = page.locator('button').filter({ hasText: /Registra|Conferma/ });
        await confirmBtn.click();

        // Should show negative stock dialog
        const dialog = page.locator('.bottom-sheet-backdrop, .modal, [class*="dialog"]');
        await expect(dialog).toBeVisible({ timeout: 5000 });
    });

    test('EV15 — Uscita confermata sotto zero aggiorna badge problemi', async ({ page }) => {
        resetDb();
        await login(page);

        // Use API to create negative stock directly (more reliable)
        await registerMovement(page, {
            tipo: 'uscita',
            socio: 'Test Socio',
            categoriaSocioId: 1,
            righe: [{ variante_id: 4, quantita: 2, prezzo: 70, tassa_sociale: false }], // L=1, take 2 → -1
            force: true,
        });

        // Refresh problemi badge
        await page.evaluate(async () => {
            if (typeof App !== 'undefined') await App.refreshProblemi();
        });
        await page.waitForTimeout(1000);

        const badge = page.locator('#badge-problemi');
        await expect(badge).not.toHaveClass(/d-none/, { timeout: 5000 });
    });
});
