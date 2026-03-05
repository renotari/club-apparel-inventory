/**
 * App — main controller: routing, login/logout, session management.
 */
const App = {
    currentPage: null,
    isAdmin: false,

    pages: ['magazzino', 'movimento', 'storico', 'problemi', 'catalogo'],

    async init() {
        // Login form
        document.getElementById('login-form').addEventListener('submit', e => {
            e.preventDefault();
            this.doLogin();
        });

        // Logout
        document.getElementById('btn-logout').addEventListener('click', () => this.doLogout());

        // Hash routing
        window.addEventListener('hashchange', () => this.route());

        // Check existing session
        const session = await API.checkSession();
        if (session) {
            this._onAuthenticated();
        } else {
            this.showLogin();
        }
    },

    _onAuthenticated() {
        this.isAdmin = API.userRole === 'admin';
        document.getElementById('nav-user').textContent = API.username;

        // Show/hide admin elements
        document.querySelectorAll('.admin-only').forEach(el => {
            el.classList.toggle('d-none', !this.isAdmin);
        });

        this.showApp();
        this.refreshProblemi();
        this.route();
    },

    showLogin(sessionExpired) {
        document.getElementById('navbar').classList.add('d-none');
        document.getElementById('tab-bar').classList.add('d-none');
        this.pages.forEach(p => document.getElementById('page-' + p).classList.add('d-none'));
        document.getElementById('page-login').classList.remove('d-none');

        document.getElementById('login-error').classList.add('d-none');
        document.getElementById('login-session-msg').classList.toggle('d-none', !sessionExpired);
        document.getElementById('login-username').value = '';
        document.getElementById('login-password').value = '';
    },

    showApp() {
        document.getElementById('page-login').classList.add('d-none');
        document.getElementById('navbar').classList.remove('d-none');
        document.getElementById('tab-bar').classList.remove('d-none');
    },

    route() {
        const hash = (location.hash || '#magazzino').slice(1);
        const page = this.pages.includes(hash) ? hash : 'magazzino';

        // Admin guard
        if (page === 'catalogo' && !this.isAdmin) {
            location.hash = '#magazzino';
            return;
        }

        this.showPage(page);
    },

    showPage(page) {
        if (this.currentPage === page) return;
        this.currentPage = page;

        // Hide all pages, show target
        this.pages.forEach(p => {
            document.getElementById('page-' + p).classList.toggle('d-none', p !== page);
        });

        // Update tab bar active state
        document.querySelectorAll('.tab-item').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.page === page);
        });

        // Render page module
        const modules = {
            magazzino: Magazzino,
            movimento: Movimento,
            storico: Storico,
            problemi: Problemi,
            catalogo: typeof Catalogo !== 'undefined' ? Catalogo : null,
        };
        const mod = modules[page];
        if (mod && typeof mod.render === 'function') {
            mod.render();
        }
    },

    async doLogin() {
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;
        const errEl = document.getElementById('login-error');
        errEl.classList.add('d-none');

        if (!username || !password) {
            errEl.textContent = 'Inserisci username e password';
            errEl.classList.remove('d-none');
            return;
        }

        const { status, data } = await API.login(username, password);
        if (status === 200 && data.success) {
            this._onAuthenticated();
        } else {
            errEl.textContent = data.error || 'Credenziali non valide';
            errEl.classList.remove('d-none');
        }
    },

    async doLogout() {
        await API.logout();
        State.clear();
        this.currentPage = null;
        this.showLogin();
        location.hash = '';
    },

    onSessionExpired() {
        this.currentPage = null;
        this.showLogin(true);
        location.hash = '';
    },

    async refreshProblemi() {
        try {
            const data = await API.getProblemi();
            const badge = document.getElementById('badge-problemi');
            if (data && data.count > 0) {
                badge.textContent = data.count;
                badge.classList.remove('d-none');
            } else {
                badge.classList.add('d-none');
            }
        } catch (e) {
            // Ignore — session might have expired
        }
    },
};

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
