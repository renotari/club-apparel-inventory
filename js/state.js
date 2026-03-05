/**
 * State management — sessionStorage persistence for form state.
 */
const State = {
    _key: 'vc_movimento_state',

    save(data) {
        try { sessionStorage.setItem(this._key, JSON.stringify(data)); } catch(e) {}
    },

    load() {
        try {
            const raw = sessionStorage.getItem(this._key);
            return raw ? JSON.parse(raw) : null;
        } catch(e) { return null; }
    },

    clear() {
        try { sessionStorage.removeItem(this._key); } catch(e) {}
    },
};

/**
 * Utility functions.
 */
const U = {
    /** Traffic light class for quantity */
    semaforoClass(qty) {
        if (qty <= 0) return 'semaforo-red';
        if (qty <= 2) return 'semaforo-yellow';
        return 'semaforo-green';
    },

    /** Format date for display (DD/MM/YYYY) */
    formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('it-CH');
    },

    /** Format CHF */
    formatCHF(val) {
        if (val === null || val === undefined) return '-';
        return parseFloat(val).toFixed(2);
    },

    /** Escape HTML */
    esc(str) {
        if (str === null || str === undefined) return '';
        const div = document.createElement('div');
        div.textContent = String(str);
        return div.innerHTML;
    },

    /** Today in YYYY-MM-DD */
    today() {
        return new Date().toISOString().slice(0, 10);
    },

    /** Debounce */
    debounce(fn, ms) {
        let t;
        return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
    },
};
