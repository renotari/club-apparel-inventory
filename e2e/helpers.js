// @ts-check
const { execFileSync } = require('child_process');

/** Reset test DB to clean state via Docker exec */
function resetDb() {
    execFileSync(
        'docker',
        ['compose', 'exec', '-T', 'php', 'php', 'tests/reset_db.php'],
        { cwd: __dirname + '/..', stdio: 'pipe', timeout: 30000 }
    );
}

/** Login helper — fills form and submits */
async function login(page, username = 'test_admin', password = 'test1234') {
    await page.goto('/');
    await page.locator('#login-username').fill(username);
    await page.locator('#login-password').fill(password);
    await page.locator('#login-form button[type="submit"]').click();
    await page.locator('#page-magazzino').waitFor({ state: 'visible', timeout: 10000 });
}

/** Login as magazziniere */
async function loginMagazziniere(page) {
    return login(page, 'test_magazziniere', 'test1234');
}

/** Register a movement via API (faster than UI for setup) */
async function registerMovement(page, { tipo, socio, categoriaSocioId, righe, data, note, force }) {
    const session = await page.evaluate(async () => {
        const resp = await fetch('/api/auth.php');
        return resp.json();
    });

    const body = {
        tipo: tipo || 'uscita',
        data_movimento: data || new Date().toISOString().split('T')[0],
        socio: socio || '',
        categoria_socio_id: categoriaSocioId || null,
        note: note || '',
        righe: righe || [],
        force: !!force,
        csrf_token: session.csrf_token,
    };

    const result = await page.evaluate(async (b) => {
        const resp = await fetch('/api/movimenti.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(b),
        });
        return { status: resp.status, data: await resp.json() };
    }, body);

    return result;
}

module.exports = { resetDb, login, loginMagazziniere, registerMovement };
