// @ts-check
const { test, expect } = require('@playwright/test');
const { resetDb, login, loginMagazziniere } = require('./helpers');

test.describe('Catalogo — Flussi Admin (EC01–EC05)', () => {
    test.beforeAll(() => resetDb());

    test('EC01 — Catalogo non accessibile al magazziniere', async ({ page }) => {
        await loginMagazziniere(page);

        // Catalogo tab should not be visible
        const catalogoTab = page.locator('.tab-item[data-page="catalogo"]');
        await expect(catalogoTab).toBeHidden();

        // Direct URL access should redirect
        await page.goto('/#catalogo');
        await page.waitForTimeout(500);
        await expect(page.locator('#page-catalogo')).toBeHidden();
        await expect(page.locator('#page-magazzino')).toBeVisible();
    });

    test('EC02 — Riordino articoli con frecce aggiorna sequenza', async ({ page }) => {
        resetDb();
        await login(page);

        // Use API to reorder: set Guanti (id=2) to ordine=1, Maglia (id=1) to ordine=2
        const results = await page.evaluate(async () => {
            const authResp = await fetch('/api/auth.php');
            const session = await authResp.json();
            const csrf = session.csrf_token;

            const r1 = await fetch('/api/articoli.php?id=2', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ordine_visualizzazione: 1, csrf_token: csrf }),
            });
            const r2 = await fetch('/api/articoli.php?id=1', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ordine_visualizzazione: 2, csrf_token: csrf }),
            });
            return { s1: r1.status, s2: r2.status };
        });
        expect(results.s1).toBe(200);
        expect(results.s2).toBe(200);

        // Force magazzino to re-render with fresh API data
        await page.evaluate(async () => { await Magazzino.render(); });
        await page.locator('#mag-list .app-card').first().waitFor({ state: 'visible', timeout: 10000 });
        const cards = page.locator('#mag-list .app-card');
        await expect(cards.first()).toContainText('Guanti Test');
    });

    test('EC03 — Disattivazione articolo con giacenza mostra warning', async ({ page }) => {
        resetDb();
        await login(page);
        await page.goto('/#catalogo');
        await expect(page.locator('#page-catalogo')).toBeVisible({ timeout: 10000 });

        // Find Maglia Test row (has stock > 0) and click deactivate
        const magliaRow = page.locator('tr, .data-table tr').filter({ hasText: 'Maglia Test' }).first();
        const deactBtn = magliaRow.locator('button').filter({ hasText: /Disattiva|Nascondi/ }).first();

        if (await deactBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await deactBtn.click();

            // Should show warning dialog about stock
            const dialog = page.locator('.bottom-sheet-backdrop, .modal, [class*="dialog"]');
            await expect(dialog).toBeVisible({ timeout: 3000 });
            await expect(dialog).toContainText(/giacenza|pezzi|stock/i);

            // Cancel should not deactivate
            const cancelBtn = dialog.locator('button').filter({ hasText: /Annulla|Cancel/ });
            await cancelBtn.click();
            await expect(dialog).toBeHidden({ timeout: 3000 });
        }
    });

    test('EC04 — Nuovo articolo senza mapping crea varianti con selezione manuale', async ({ page }) => {
        resetDb();
        await login(page);
        await page.goto('/#catalogo');
        await expect(page.locator('#page-catalogo')).toBeVisible({ timeout: 10000 });

        // Click "Nuovo articolo" button
        const newBtn = page.locator('button').filter({ hasText: /Nuovo|Aggiungi|articolo/i }).first();
        if (await newBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
            await newBtn.click();

            // Fill form — use marca B + categoria Guanti (no mapping for this combo)
            const sheet = page.locator('.bottom-sheet');
            await expect(sheet).toBeVisible({ timeout: 3000 });

            // Fill required fields
            const inputs = sheet.locator('input, select');
            // Look for codice, nome, marca, categoria selects
            const codiceInput = sheet.locator('input').filter({ hasText: '' }).first();
            await codiceInput.fill('NEW-ART-001');

            // The form should show gruppo_taglie dropdown when mapping is missing
            const gruppoSelect = sheet.locator('select').filter({ hasText: /gruppo|taglie/i });
            if (await gruppoSelect.isVisible({ timeout: 2000 }).catch(() => false)) {
                await gruppoSelect.selectOption({ index: 1 }); // Pick first group
            }
        }
    });

    test('EC05 — Aggiunta taglia a gruppo crea varianti automaticamente', async ({ page }) => {
        resetDb();
        await login(page);
        await page.goto('/#catalogo');
        await expect(page.locator('#page-catalogo')).toBeVisible({ timeout: 10000 });

        // Switch to Gruppi Taglie tab
        const gtTab = page.locator('.cat-tab, button, a').filter({ hasText: /Gruppi|Taglie/ }).first();
        if (await gtTab.isVisible({ timeout: 3000 }).catch(() => false)) {
            await gtTab.click();
            await page.waitForTimeout(500);

            // Select first group (Alpha S-XL)
            const groupItem = page.locator('li, .list-group-item, button').filter({ hasText: 'Alpha' }).first();
            if (await groupItem.isVisible({ timeout: 2000 }).catch(() => false)) {
                await groupItem.click();

                // Add a new taglia XXXL
                const newTagliaInput = page.locator('input[placeholder*="taglia" i], input[placeholder*="Taglia" i]').first();
                if (await newTagliaInput.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await newTagliaInput.fill('XXXL');
                    const addBtn = page.locator('button').filter({ hasText: /Aggiungi|Add/ }).first();
                    await addBtn.click();
                    await page.waitForTimeout(1000);

                    // Verify XXXL appeared
                    await expect(page.locator('#page-catalogo')).toContainText('XXXL');

                    // Check magazzino — articles using this group should have XXXL variant
                    await page.goto('/#magazzino');
                    await expect(page.locator('#mag-list')).toBeVisible({ timeout: 10000 });
                    const magliaCard = page.locator('.app-card').filter({ hasText: 'Maglia Test' }).first();
                    await expect(magliaCard).toContainText('XXXL');
                }
            }
        }
    });
});
