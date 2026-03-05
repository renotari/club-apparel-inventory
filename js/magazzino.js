/**
 * Magazzino page — warehouse dashboard with traffic light stock display.
 * All dynamic values are escaped via U.esc() to prevent XSS.
 */
const Magazzino = {
    data: null,
    searchTerm: '',

    async render() {
        const el = document.getElementById('page-magazzino');
        el.innerHTML = '';

        // Header
        const header = document.createElement('div');
        header.className = 'mag-header';
        header.innerHTML = [
            '<div class="mag-total">Valore magazzino</div>',
            '<div class="d-flex align-items-baseline gap-2">',
            '  <span id="mag-total-value" class="mag-total-value">-</span>',
            '  <span class="fs-13 text-mid">CHF</span>',
            '  <span id="mag-note-prezzo" class="fs-11 text-light ms-auto"></span>',
            '</div>',
            '<input type="search" id="mag-search" class="form-control mt-3" placeholder="Cerca articolo o marca...">',
        ].join('');
        el.appendChild(header);

        // List container
        const list = document.createElement('div');
        list.id = 'mag-list';
        list.className = 'mag-list';
        el.appendChild(list);

        // Action bar
        const bar = document.createElement('div');
        bar.className = 'action-bar';
        bar.innerHTML = [
            '<div class="export-dropdown">',
            '  <button id="btn-export" class="btn btn-sm btn-ghost">Esporta Excel</button>',
            '  <div id="export-menu" class="export-menu d-none"></div>',
            '</div>',
            '<a href="#movimento" class="btn btn-accent flex-grow-1 fw-semibold text-center">+ Movimento</a>',
        ].join('');
        el.appendChild(bar);

        document.getElementById('mag-search').addEventListener('input',
            U.debounce(e => { this.searchTerm = e.target.value.toLowerCase(); this.renderList(); }, 200));
        document.getElementById('btn-export').addEventListener('click', () => this.toggleExportMenu());

        await this.loadData();
    },

    async loadData() {
        this.data = await API.getMagazzino();
        document.getElementById('mag-total-value').textContent = U.formatCHF(this.data.totale_chf);
        const n = this.data.varianti_senza_prezzo || 0;
        document.getElementById('mag-note-prezzo').textContent =
            n > 0 ? '(' + n + ' varianti senza prezzo escluse)' : '';
        this.renderList();
        this.buildExportMenu();
    },

    renderList() {
        const container = document.getElementById('mag-list');
        if (!this.data) return;
        container.innerHTML = '';

        const filtered = this.data.articoli.filter(a => {
            if (!this.searchTerm) return true;
            return a.nome.toLowerCase().includes(this.searchTerm)
                || a.marca.toLowerCase().includes(this.searchTerm);
        });

        if (!filtered.length) {
            const p = document.createElement('p');
            p.className = 'text-center text-mid py-4';
            p.textContent = 'Nessun articolo trovato';
            container.appendChild(p);
            return;
        }

        filtered.forEach(a => {
            const card = document.createElement('div');
            card.className = 'app-card';

            // Header
            const hdr = document.createElement('div');
            hdr.className = 'd-flex justify-content-between align-items-start mb-2';
            const info = document.createElement('div');
            const nome = document.createElement('div');
            nome.className = 'fw-semibold fs-14';
            nome.textContent = a.nome;
            const meta = document.createElement('div');
            meta.className = 'fs-11 text-light';
            meta.textContent = a.marca + ' \u00B7 ' + a.categoria;
            info.appendChild(nome);
            info.appendChild(meta);
            const codice = document.createElement('span');
            codice.className = 'mono fs-11 text-light';
            codice.textContent = a.codice;
            hdr.appendChild(info);
            hdr.appendChild(codice);
            card.appendChild(hdr);

            // Size badges
            const badges = document.createElement('div');
            badges.className = 'd-flex flex-wrap gap-2';
            a.varianti.forEach(v => {
                const badge = document.createElement('div');
                badge.className = 'size-badge ' + U.semaforoClass(v.giacenza);
                const lbl = document.createElement('span');
                lbl.className = 'size-label';
                lbl.textContent = v.taglia;
                const qty = document.createElement('span');
                qty.className = 'size-qty';
                qty.textContent = v.giacenza;
                badge.appendChild(lbl);
                badge.appendChild(qty);
                badges.appendChild(badge);
            });
            card.appendChild(badges);
            container.appendChild(card);
        });
    },

    buildExportMenu() {
        const menu = document.getElementById('export-menu');
        menu.innerHTML = '';
        const currentYear = new Date().getFullYear();
        [currentYear, currentYear - 1, currentYear - 2].forEach(y => {
            const a = document.createElement('a');
            a.href = API.exportUrl(y);
            a.className = 'export-menu-item' + (y === currentYear ? ' selected' : '');
            a.target = '_blank';
            a.textContent = y;
            menu.appendChild(a);
        });
    },

    toggleExportMenu() {
        document.getElementById('export-menu').classList.toggle('d-none');
    },
};
