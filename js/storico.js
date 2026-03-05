/**
 * Storico page — movement history with filters, expand/collapse, edit/delete.
 * All dynamic content uses textContent for XSS safety.
 */
const Storico = {
    movimenti: [],
    total: 0,
    page: 1,
    limit: 20,
    filters: { tipo: '', da: '', a: '', socio: '', articolo_id: '' },
    expanded: {},
    filtersOpen: false,
    articoli: [],

    async render() {
        const el = document.getElementById('page-storico');
        el.textContent = '';

        // Filter toggle in header
        const header = document.createElement('div');
        header.className = 'd-flex align-items-center justify-content-between px-3 py-2 bg-white border-bottom';
        const title = document.createElement('span');
        title.className = 'fw-semibold';
        title.textContent = 'Storico Movimenti';
        const filterBtn = document.createElement('button');
        filterBtn.className = 'btn btn-sm btn-ghost';
        filterBtn.textContent = 'Filtri';
        filterBtn.addEventListener('click', () => { this.filtersOpen = !this.filtersOpen; this.renderPage(); });
        header.appendChild(title);
        header.appendChild(filterBtn);
        el.appendChild(header);

        // Filter panel
        if (this.filtersOpen) {
            el.appendChild(this._buildFilterPanel());
        }

        // List container
        const list = document.createElement('div');
        list.id = 'storico-list';
        el.appendChild(list);

        // Load articles for filter dropdown
        if (!this.articoli.length) {
            const artData = await API.getArticoli();
            this.articoli = artData.articoli || [];
        }

        await this.loadData();
    },

    renderPage() {
        this.render();
    },

    async loadData() {
        const params = { page: this.page, limit: this.limit };
        if (this.filters.tipo) params.tipo = this.filters.tipo;
        if (this.filters.da) params.da = this.filters.da;
        if (this.filters.a) params.a = this.filters.a;
        if (this.filters.socio) params.socio = this.filters.socio;
        if (this.filters.articolo_id) params.articolo_id = this.filters.articolo_id;

        const data = await API.getMovimenti(params);
        this.movimenti = data.movimenti || [];
        this.total = data.total || 0;
        this.renderList();
    },

    renderList() {
        const container = document.getElementById('storico-list');
        if (!container) return;
        container.textContent = '';

        if (!this.movimenti.length) {
            const p = document.createElement('p');
            p.className = 'text-center text-mid py-4';
            p.textContent = 'Nessun movimento trovato';
            container.appendChild(p);
            return;
        }

        // Group by date
        let lastDate = '';
        this.movimenti.forEach(m => {
            const date = m.data_movimento;
            if (date !== lastDate) {
                lastDate = date;
                const sep = document.createElement('div');
                sep.className = 'date-separator';
                const dateSpan = document.createElement('span');
                dateSpan.textContent = U.formatDate(date);
                const line = document.createElement('div');
                line.className = 'line';
                sep.appendChild(dateSpan);
                sep.appendChild(line);
                container.appendChild(sep);
            }

            const card = this._buildMovCard(m);
            container.appendChild(card);
        });

        // Pagination
        if (this.total > this.limit) {
            const pages = Math.ceil(this.total / this.limit);
            const nav = document.createElement('div');
            nav.className = 'd-flex justify-content-center gap-2 py-3';
            for (let p = 1; p <= pages; p++) {
                const btn = document.createElement('button');
                btn.className = 'btn btn-sm ' + (p === this.page ? 'btn-accent' : 'btn-ghost');
                btn.textContent = p;
                btn.addEventListener('click', () => { this.page = p; this.loadData(); });
                nav.appendChild(btn);
            }
            container.appendChild(nav);
        }
    },

    _buildMovCard(m) {
        const card = document.createElement('div');
        card.className = 'mov-card';
        const isExpanded = this.expanded[m.id];

        // Header
        const header = document.createElement('div');
        header.className = 'mov-card-header';
        header.addEventListener('click', () => {
            this.expanded[m.id] = !this.expanded[m.id];
            this.renderList();
        });

        const badge = document.createElement('span');
        badge.className = 'badge-tipo ' + (m.tipo === 'uscita' ? 'badge-uscita' : 'badge-entrata');
        badge.textContent = m.tipo;
        header.appendChild(badge);

        const info = document.createElement('div');
        info.style.flex = '1';
        if (m.socio) {
            const socio = document.createElement('div');
            socio.className = 'fw-semibold fs-14';
            socio.textContent = m.socio;
            info.appendChild(socio);
        }
        const meta = document.createElement('div');
        meta.className = 'fs-11 text-light';
        const parts = [U.formatDate(m.data_movimento)];
        if (m.categoria_socio_nome) parts.push(m.categoria_socio_nome);
        parts.push((m.righe || []).length + ' art.');
        meta.textContent = parts.join(' \u00B7 ');
        info.appendChild(meta);
        if (m.note) {
            const noteEl = document.createElement('div');
            noteEl.className = 'fs-12 text-mid mt-1';
            noteEl.textContent = m.note;
            info.appendChild(noteEl);
        }
        header.appendChild(info);

        const chevron = document.createElement('span');
        chevron.className = 'chevron' + (isExpanded ? ' open' : '');
        chevron.textContent = '\u25BE';
        header.appendChild(chevron);
        card.appendChild(header);

        // Body (expanded)
        if (isExpanded) {
            const body = document.createElement('div');
            body.className = 'mov-card-body';

            (m.righe || []).forEach((r, i) => {
                const item = document.createElement('div');
                item.className = 'mov-item';
                const qtyStr = (r.quantita > 1 ? r.quantita + '\u00D7 ' : '');
                const nameSpan = document.createElement('span');
                nameSpan.style.flex = '1';
                nameSpan.textContent = qtyStr + r.articolo_nome;
                item.appendChild(nameSpan);
                const sizeBadge = document.createElement('span');
                sizeBadge.className = 'badge-tipo badge-uscita';
                sizeBadge.style.fontSize = '10px';
                sizeBadge.textContent = r.taglia_etichetta;
                item.appendChild(sizeBadge);
                body.appendChild(item);
            });

            // Action buttons
            const actions = document.createElement('div');
            actions.className = 'd-flex gap-2 p-2 border-top';
            const editBtn = document.createElement('button');
            editBtn.className = 'btn btn-sm btn-ghost flex-grow-1';
            editBtn.textContent = 'Modifica';
            editBtn.addEventListener('click', e => { e.stopPropagation(); this._showEditDialog(m); });
            const delBtn = document.createElement('button');
            delBtn.className = 'btn btn-sm btn-danger-outline flex-grow-1';
            delBtn.textContent = 'Elimina';
            delBtn.addEventListener('click', e => { e.stopPropagation(); this._showDeleteDialog(m); });
            actions.appendChild(editBtn);
            actions.appendChild(delBtn);
            body.appendChild(actions);

            card.appendChild(body);
        }

        return card;
    },

    _buildFilterPanel() {
        const panel = document.createElement('div');
        panel.className = 'app-card mx-3 mt-2';

        // Tipo buttons
        const tipoRow = document.createElement('div');
        tipoRow.className = 'mb-2';
        const tipoLabel = document.createElement('div');
        tipoLabel.className = 'fs-11 fw-600 text-mid mb-1';
        tipoLabel.textContent = 'TIPO';
        tipoRow.appendChild(tipoLabel);
        const tipoGroup = document.createElement('div');
        tipoGroup.className = 'd-flex gap-1';
        ['', 'uscita', 'entrata'].forEach(t => {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm ' + (this.filters.tipo === t ? 'btn-accent' : 'btn-ghost');
            btn.textContent = t || 'Tutti';
            btn.addEventListener('click', () => { this.filters.tipo = t; this.page = 1; this.loadData(); });
            tipoGroup.appendChild(btn);
        });
        tipoRow.appendChild(tipoGroup);
        panel.appendChild(tipoRow);

        // Date range
        const dateRow = document.createElement('div');
        dateRow.className = 'mb-2 d-flex gap-2';
        ['Da', 'A'].forEach((lbl, i) => {
            const grp = document.createElement('div');
            grp.style.flex = '1';
            const label = document.createElement('label');
            label.className = 'fs-11 fw-600 text-mid';
            label.textContent = lbl;
            const input = document.createElement('input');
            input.type = 'date';
            input.className = 'form-control form-control-sm';
            input.value = i === 0 ? this.filters.da : this.filters.a;
            input.addEventListener('change', e => {
                this.filters[i === 0 ? 'da' : 'a'] = e.target.value;
                this.page = 1; this.loadData();
            });
            grp.appendChild(label);
            grp.appendChild(input);
            dateRow.appendChild(grp);
        });
        panel.appendChild(dateRow);

        // Socio
        const socioGrp = document.createElement('div');
        socioGrp.className = 'mb-2';
        const socioLabel = document.createElement('label');
        socioLabel.className = 'fs-11 fw-600 text-mid';
        socioLabel.textContent = 'SOCIO';
        const socioInput = document.createElement('input');
        socioInput.type = 'text';
        socioInput.className = 'form-control form-control-sm';
        socioInput.value = this.filters.socio;
        socioInput.addEventListener('input', U.debounce(e => {
            this.filters.socio = e.target.value; this.page = 1; this.loadData();
        }, 300));
        socioGrp.appendChild(socioLabel);
        socioGrp.appendChild(socioInput);
        panel.appendChild(socioGrp);

        // Articolo dropdown
        const artGrp = document.createElement('div');
        const artLabel = document.createElement('label');
        artLabel.className = 'fs-11 fw-600 text-mid';
        artLabel.textContent = 'ARTICOLO';
        const artSelect = document.createElement('select');
        artSelect.className = 'form-select form-select-sm';
        const defOpt = document.createElement('option');
        defOpt.value = '';
        defOpt.textContent = 'Tutti';
        artSelect.appendChild(defOpt);
        this.articoli.forEach(a => {
            const opt = document.createElement('option');
            opt.value = a.id;
            opt.textContent = a.nome;
            if (String(a.id) === String(this.filters.articolo_id)) opt.selected = true;
            artSelect.appendChild(opt);
        });
        artSelect.addEventListener('change', e => { this.filters.articolo_id = e.target.value; this.page = 1; this.loadData(); });
        artGrp.appendChild(artLabel);
        artGrp.appendChild(artSelect);
        panel.appendChild(artGrp);

        return panel;
    },

    _showEditDialog(m) {
        const backdrop = document.createElement('div');
        backdrop.className = 'bottom-sheet-backdrop';
        const sheet = document.createElement('div');
        sheet.className = 'bottom-sheet';

        const title = document.createElement('h5');
        title.className = 'fw-bold mb-3';
        title.textContent = 'Modifica movimento';
        sheet.appendChild(title);

        const fields = { socio: m.socio || '', note: m.note || '', categoria_socio_id: m.categoria_socio_id || '' };

        // Socio
        const socioGrp = document.createElement('div');
        socioGrp.className = 'mb-2';
        const socioLbl = document.createElement('label');
        socioLbl.className = 'form-label small fw-medium';
        socioLbl.textContent = 'Socio';
        const socioInput = document.createElement('input');
        socioInput.type = 'text';
        socioInput.className = 'form-control';
        socioInput.value = fields.socio;
        socioInput.addEventListener('input', e => fields.socio = e.target.value);
        socioGrp.appendChild(socioLbl);
        socioGrp.appendChild(socioInput);
        sheet.appendChild(socioGrp);

        // Note
        const noteGrp = document.createElement('div');
        noteGrp.className = 'mb-2';
        const noteLbl = document.createElement('label');
        noteLbl.className = 'form-label small fw-medium';
        noteLbl.textContent = 'Note';
        const noteInput = document.createElement('input');
        noteInput.type = 'text';
        noteInput.className = 'form-control';
        noteInput.value = fields.note;
        noteInput.addEventListener('input', e => fields.note = e.target.value);
        noteGrp.appendChild(noteLbl);
        noteGrp.appendChild(noteInput);
        sheet.appendChild(noteGrp);

        // Righe info (read-only)
        const infoTitle = document.createElement('div');
        infoTitle.className = 'fw-semibold fs-13 mt-3 mb-1';
        infoTitle.textContent = 'Articoli (non modificabili)';
        sheet.appendChild(infoTitle);
        (m.righe || []).forEach(r => {
            const item = document.createElement('div');
            item.className = 'fs-12 text-mid';
            item.textContent = r.articolo_nome + ' ' + r.taglia_etichetta + ' \u00D7' + r.quantita;
            sheet.appendChild(item);
        });

        // Buttons
        const btns = document.createElement('div');
        btns.className = 'd-flex gap-2 mt-3';
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn btn-ghost flex-grow-1';
        cancelBtn.textContent = 'Annulla';
        cancelBtn.addEventListener('click', () => backdrop.remove());
        const saveBtn = document.createElement('button');
        saveBtn.className = 'btn btn-accent flex-grow-1';
        saveBtn.textContent = 'Salva';
        saveBtn.addEventListener('click', async () => {
            await API.put('/api/movimenti.php?id=' + m.id, fields);
            backdrop.remove();
            this.loadData();
        });
        btns.appendChild(cancelBtn);
        btns.appendChild(saveBtn);
        sheet.appendChild(btns);

        backdrop.appendChild(sheet);
        backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.remove(); });
        document.body.appendChild(backdrop);
    },

    _showDeleteDialog(m) {
        const backdrop = document.createElement('div');
        backdrop.className = 'bottom-sheet-backdrop';
        const sheet = document.createElement('div');
        sheet.className = 'bottom-sheet';

        const title = document.createElement('h5');
        title.className = 'fw-bold mb-2';
        title.textContent = 'Elimina movimento';
        sheet.appendChild(title);

        const desc = document.createElement('p');
        desc.className = 'fs-13 text-mid';
        desc.textContent = 'Questa operazione \u00E8 irreversibile. Le giacenze verranno aggiornate.';
        sheet.appendChild(desc);

        const info = document.createElement('div');
        info.className = 'fs-13 mb-3';
        info.textContent = m.tipo + ' del ' + U.formatDate(m.data_movimento) + ' (' + (m.righe || []).length + ' articoli)';
        sheet.appendChild(info);

        const btns = document.createElement('div');
        btns.className = 'd-flex gap-2';
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn btn-ghost flex-grow-1';
        cancelBtn.textContent = 'Annulla';
        cancelBtn.addEventListener('click', () => backdrop.remove());
        const delBtn = document.createElement('button');
        delBtn.className = 'btn btn-danger-outline flex-grow-1';
        delBtn.textContent = 'Elimina';
        delBtn.addEventListener('click', async () => {
            const res = await API.del('/api/movimenti.php?id=' + m.id);
            if (res.status === 409) {
                // Force needed
                const res2 = await API.del('/api/movimenti.php?id=' + m.id, { force: true });
            }
            backdrop.remove();
            App.refreshProblemi();
            this.loadData();
        });
        btns.appendChild(cancelBtn);
        btns.appendChild(delBtn);
        sheet.appendChild(btns);

        backdrop.appendChild(sheet);
        backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.remove(); });
        document.body.appendChild(backdrop);
    },
};
