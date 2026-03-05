/**
 * API client — handles fetch calls, CSRF, and session expiry.
 */
const API = {
    csrfToken: '',
    userRole: '',
    userId: null,
    username: '',

    async _fetch(url, options = {}) {
        const resp = await fetch(url, options);
        if (resp.status === 401) {
            App.onSessionExpired();
            throw new Error('session_expired');
        }
        return resp;
    },

    async get(url) {
        const resp = await this._fetch(url);
        return resp.json();
    },

    _updateCsrfToken(responseData, response) {
        // Prefer header (always present on mutating requests), fallback to body
        const headerToken = response && response.headers.get('X-CSRF-Token');
        if (headerToken) {
            this.csrfToken = headerToken;
        } else if (responseData && responseData.csrf_token) {
            this.csrfToken = responseData.csrf_token;
        }
    },

    async post(url, data) {
        data.csrf_token = this.csrfToken;
        const resp = await this._fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        const result = await resp.json();
        this._updateCsrfToken(result, resp);
        return { status: resp.status, data: result };
    },

    async put(url, data) {
        data.csrf_token = this.csrfToken;
        const resp = await this._fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        const result = await resp.json();
        this._updateCsrfToken(result, resp);
        return { status: resp.status, data: result };
    },

    async del(url, data = {}) {
        data.csrf_token = this.csrfToken;
        const resp = await this._fetch(url, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        const result = await resp.json();
        this._updateCsrfToken(result, resp);
        return { status: resp.status, data: result };
    },

    async login(username, password) {
        const resp = await fetch('/api/auth.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'login', username, password }),
        });
        const data = await resp.json();
        if (resp.ok && data.success) {
            this.csrfToken = data.csrf_token;
            this.userRole = data.role;
            this.userId = data.user_id;
            this.username = data.username;
        }
        return { status: resp.status, data };
    },

    async logout() {
        await fetch('/api/auth.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'logout', csrf_token: this.csrfToken }),
        });
        this.csrfToken = '';
        this.userRole = '';
        this.userId = null;
        this.username = '';
    },

    async checkSession() {
        const resp = await fetch('/api/auth.php');
        if (!resp.ok) return null;
        const data = await resp.json();
        if (data.user_id) {
            this.csrfToken = data.csrf_token;
            this.userRole = data.role;
            this.userId = data.user_id;
            this.username = data.username;
            return data;
        }
        return null;
    },

    // Convenience methods
    getMagazzino()       { return this.get('/api/magazzino.php'); },
    getArticoli()        { return this.get('/api/articoli.php'); },
    getMovimenti(params) { const qs = new URLSearchParams(params).toString(); return this.get('/api/movimenti.php' + (qs ? '?' + qs : '')); },
    getProblemi()        { return this.get('/api/problemi.php'); },
    getCategorieSoci()   { return this.get('/api/categorie_soci.php'); },
    getMarche(all)       { return this.get('/api/marche.php' + (all ? '?all' : '')); },
    getCategorie(all)    { return this.get('/api/categorie.php' + (all ? '?all' : '')); },
    getGruppiTaglie()    { return this.get('/api/gruppi_taglie.php'); },
    getMapping()         { return this.get('/api/mapping.php'); },
    getUtenti()          { return this.get('/api/utenti.php'); },
    getSociAutocomplete(q) { return this.get('/api/soci/autocomplete.php?q=' + encodeURIComponent(q)); },

    exportUrl(anno) { return '/api/export_magazzino.php' + (anno ? '?anno=' + anno : ''); },
};
