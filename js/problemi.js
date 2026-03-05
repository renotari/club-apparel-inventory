/**
 * Problemi page — issues panel showing negative stock, deactivated articles,
 * missing prices.
 */
const Problemi = {
    data: null,

    async render() {
        const el = document.getElementById('page-problemi');
        el.textContent = '';

        const header = document.createElement('div');
        header.className = 'px-3 py-3 bg-white border-bottom';
        const title = document.createElement('h5');
        title.className = 'fw-bold m-0';
        title.textContent = 'Problemi';
        header.appendChild(title);
        el.appendChild(header);

        const container = document.createElement('div');
        container.id = 'problemi-list';
        container.className = 'px-3 py-2';
        el.appendChild(container);

        await this.loadData();
    },

    async loadData() {
        this.data = await API.getProblemi();
        this.renderList();
    },

    renderList() {
        const container = document.getElementById('problemi-list');
        if (!container) return;
        container.textContent = '';

        if (!this.data || this.data.count === 0) {
            const empty = document.createElement('div');
            empty.className = 'text-center py-5';
            const icon = document.createElement('div');
            icon.className = 'fs-1 mb-2';
            icon.textContent = '\u2705';
            const msg = document.createElement('div');
            msg.className = 'text-mid';
            msg.textContent = 'Nessun problema rilevato';
            empty.appendChild(icon);
            empty.appendChild(msg);
            container.appendChild(empty);
            return;
        }

        // Group by type
        const groups = {
            giacenza_negativa: { label: 'Giacenza negativa', color: 'red', items: [] },
            articolo_disattivato_con_giacenza: { label: 'Articoli disattivati con giacenza', color: 'yellow', items: [] },
            prezzo_mancante: { label: 'Prezzo mancante', color: 'yellow', items: [] },
        };

        (this.data.problemi || []).forEach(p => {
            if (groups[p.tipo]) groups[p.tipo].items.push(p);
        });

        Object.entries(groups).forEach(([tipo, group]) => {
            if (!group.items.length) return;

            const section = document.createElement('div');
            section.className = 'mb-3';
            const sectionTitle = document.createElement('div');
            sectionTitle.className = 'fs-11 fw-600 text-mid mb-2';
            sectionTitle.style.textTransform = 'uppercase';
            sectionTitle.style.letterSpacing = '.5px';
            sectionTitle.textContent = group.label + ' (' + group.items.length + ')';
            section.appendChild(sectionTitle);

            group.items.forEach(p => {
                const item = document.createElement('div');
                item.className = 'problema-item';

                const badge = document.createElement('span');
                badge.className = 'problema-tipo';
                badge.style.background = group.color === 'red' ? 'var(--c-red-light)' : 'var(--c-yellow-light)';
                badge.style.color = group.color === 'red' ? 'var(--c-red)' : 'var(--c-yellow)';

                if (tipo === 'giacenza_negativa') {
                    badge.textContent = 'Giacenza: ' + p.giacenza;
                    const text = document.createElement('span');
                    text.className = 'ms-2 fs-13';
                    text.textContent = (p.articolo || '') + ' ' + (p.taglia || '');
                    item.appendChild(badge);
                    item.appendChild(text);
                    // Link to storico
                    const link = document.createElement('a');
                    link.href = '#storico';
                    link.className = 'ms-auto fs-11 text-accent';
                    link.textContent = 'Vedi storico';
                    item.style.display = 'flex';
                    item.style.alignItems = 'center';
                    item.appendChild(link);
                } else if (tipo === 'articolo_disattivato_con_giacenza') {
                    badge.textContent = 'Giacenza: ' + p.giacenza_totale;
                    const text = document.createElement('span');
                    text.className = 'ms-2 fs-13';
                    text.textContent = p.articolo || ('Articolo #' + p.articolo_id);
                    item.appendChild(badge);
                    item.appendChild(text);
                } else {
                    badge.textContent = 'No prezzo';
                    const text = document.createElement('span');
                    text.className = 'ms-2 fs-13';
                    text.textContent = (p.articolo || '') + ' ' + (p.taglia || '');
                    item.appendChild(badge);
                    item.appendChild(text);
                }

                section.appendChild(item);
            });
            container.appendChild(section);
        });
    },
};
