/**
 * Movimento page — two-step movement registration form.
 * Step 1: Select type, header fields, articles+sizes
 * Step 2: Review, set prices, tassa_sociale, confirm
 * Note: innerHTML usage is only for static HTML content without user data.
 * All dynamic user data is set via textContent or DOM APIs.
 */
const Movimento = {
    step: 1,
    tipo: 'uscita',
    data_movimento: '',
    socio: '',
    categoria_socio_id: '',
    note: '',
    articoli: [],
    categorieSoci: [],
    selections: {},
    righeStep2: [],

    async render() {
        this.data_movimento = this.data_movimento || U.today();
        const saved = State.load();
        if (saved) {
            this.step = saved.step || 1;
            this.tipo = saved.tipo || 'uscita';
            this.data_movimento = saved.data_movimento || U.today();
            this.socio = saved.socio || '';
            this.categoria_socio_id = saved.categoria_socio_id || '';
            this.note = saved.note || '';
            this.selections = saved.selections || {};
            this.righeStep2 = saved.righeStep2 || [];
        }
        const [artData, catData] = await Promise.all([
            API.getArticoli(),
            API.getCategorieSoci(),
        ]);
        this.articoli = artData.articoli || [];
        this.categorieSoci = catData.categorie_soci || [];
        this.renderPage();
    },

    renderPage() {
        const el = document.getElementById('page-movimento');
        el.textContent = '';
        if (this.step === 1) this.renderStep1(el);
        else this.renderStep2(el);
        this.saveState();
    },

    renderStep1(el) {
        // Type toggle
        const toggle = document.createElement('div');
        toggle.className = 'tipo-toggle m-3';
        ['uscita', 'entrata'].forEach(t => {
            const btn = document.createElement('button');
            btn.className = 'tipo-btn' + (this.tipo === t ? (t === 'uscita' ? ' active-uscita' : ' active-entrata') : '');
            btn.textContent = t === 'uscita' ? 'Uscita' : 'Entrata';
            btn.addEventListener('click', () => { this.tipo = t; this.renderPage(); });
            toggle.appendChild(btn);
        });
        el.appendChild(toggle);

        // Header fields card
        const header = document.createElement('div');
        header.className = 'app-card mx-3';

        // Data
        header.appendChild(this._formGroup('Data', 'date', this.data_movimento, v => {
            if (v > U.today()) v = U.today();
            this.data_movimento = v;
            this.saveState();
        }));

        // Socio with autocomplete
        const socioWrap = document.createElement('div');
        socioWrap.className = 'mb-2 position-relative';
        const socioLabel = document.createElement('label');
        socioLabel.className = 'form-label small fw-medium mb-1';
        socioLabel.textContent = 'Socio';
        if (this.tipo === 'uscita') {
            const req = document.createElement('span');
            req.className = 'text-red';
            req.textContent = ' *';
            socioLabel.appendChild(req);
        }
        const socioInput = document.createElement('input');
        socioInput.type = 'text';
        socioInput.className = 'form-control';
        socioInput.value = this.socio;
        socioInput.placeholder = 'Nome socio';
        socioInput.addEventListener('input', U.debounce(async e => {
            this.socio = e.target.value;
            this.saveState();
            this._updateReviewBtn();
            if (e.target.value.length >= 2) {
                const res = await API.getSociAutocomplete(e.target.value);
                this._showAutocomplete(socioWrap, res.soci || [], socioInput);
            } else {
                this._hideAutocomplete(socioWrap);
            }
        }, 300));
        socioInput.addEventListener('blur', () => setTimeout(() => this._hideAutocomplete(socioWrap), 200));
        socioWrap.appendChild(socioLabel);
        socioWrap.appendChild(socioInput);
        header.appendChild(socioWrap);

        // Categoria socio
        const catGroup = document.createElement('div');
        catGroup.className = 'mb-2';
        const catLabel = document.createElement('label');
        catLabel.className = 'form-label small fw-medium mb-1';
        catLabel.textContent = 'Categoria socio ';
        const catOpt = document.createElement('span');
        catOpt.className = 'text-light';
        catOpt.textContent = '(opzionale)';
        catLabel.appendChild(catOpt);
        const catSelect = document.createElement('select');
        catSelect.className = 'form-select';
        const emptyOpt = document.createElement('option');
        emptyOpt.value = '';
        emptyOpt.textContent = '\u2014';
        catSelect.appendChild(emptyOpt);
        this.categorieSoci.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = c.nome;
            if (String(c.id) === String(this.categoria_socio_id)) opt.selected = true;
            catSelect.appendChild(opt);
        });
        catSelect.addEventListener('change', e => { this.categoria_socio_id = e.target.value; this.saveState(); });
        catGroup.appendChild(catLabel);
        catGroup.appendChild(catSelect);
        header.appendChild(catGroup);

        // Note
        header.appendChild(this._formGroup('Note', 'text', this.note, v => { this.note = v; this.saveState(); }, 'opzionale'));
        el.appendChild(header);

        // Article list title
        const listTitle = document.createElement('div');
        listTitle.className = 'px-3 pt-3 pb-1 fw-semibold fs-13 text-mid';
        listTitle.textContent = 'Seleziona articoli';
        el.appendChild(listTitle);

        // Article list
        const listWrap = document.createElement('div');
        listWrap.className = 'app-card mx-3 p-0 overflow-hidden';
        this.articoli.forEach(art => {
            const row = document.createElement('div');
            const sel = this.selections[art.id];
            row.className = 'art-row' + (sel ? ' selected' : '');

            const info = document.createElement('div');
            info.style.flex = '1';
            const name = document.createElement('div');
            name.className = 'art-name';
            name.textContent = art.nome;
            const marca = document.createElement('div');
            marca.className = 'art-marca';
            marca.textContent = art.marca_nome;
            info.appendChild(name);
            info.appendChild(marca);
            row.appendChild(info);

            const select = document.createElement('select');
            const defOpt = document.createElement('option');
            defOpt.value = '';
            defOpt.textContent = '\u2014';
            select.appendChild(defOpt);
            (art.taglie || []).forEach(t => {
                const opt = document.createElement('option');
                opt.value = t.variante_id;
                opt.textContent = t.taglia;
                opt.dataset.taglia = t.taglia;
                if (sel && String(sel.varianteId) === String(t.variante_id)) opt.selected = true;
                select.appendChild(opt);
            });
            select.addEventListener('change', e => {
                if (e.target.value) {
                    const opt = e.target.selectedOptions[0];
                    this.selections[art.id] = {
                        varianteId: parseInt(e.target.value),
                        taglia: opt.dataset.taglia,
                        articoloNome: art.nome,
                        prezzoAcquisto: art.prezzo_acquisto,
                        prezzoVendita: art.prezzo_vendita,
                    };
                } else {
                    delete this.selections[art.id];
                }
                this.renderPage();
            });
            row.appendChild(select);
            listWrap.appendChild(row);
        });
        el.appendChild(listWrap);

        // Selection summary
        const selCount = Object.keys(this.selections).length;
        if (selCount > 0) {
            const summary = document.createElement('div');
            summary.className = 'selection-summary';
            const lbl = document.createElement('div');
            lbl.className = 'fw-semibold fs-13 mb-1';
            lbl.textContent = selCount + ' articol' + (selCount === 1 ? 'o' : 'i') + ' selezionat' + (selCount === 1 ? 'o' : 'i');
            summary.appendChild(lbl);
            Object.values(this.selections).forEach(s => {
                const item = document.createElement('div');
                item.className = 'fs-12';
                item.textContent = s.articoloNome + ' \u2014 ';
                const badge = document.createElement('span');
                badge.className = 'text-accent fw-600';
                badge.textContent = s.taglia;
                item.appendChild(badge);
                summary.appendChild(item);
            });
            el.appendChild(summary);
        }

        // Bottom bar
        const bar = document.createElement('div');
        bar.className = 'action-bar';
        const cancelBtn = document.createElement('a');
        cancelBtn.href = '#magazzino';
        cancelBtn.className = 'btn btn-ghost';
        cancelBtn.textContent = 'Annulla';
        bar.appendChild(cancelBtn);

        const canConfirm = selCount > 0 && (this.tipo === 'entrata' || this.socio.trim());
        const reviewBtn = document.createElement('button');
        reviewBtn.id = 'btn-review';
        reviewBtn.className = 'btn btn-accent flex-grow-1 fw-semibold';
        reviewBtn.textContent = 'Rivedi (' + selCount + ')';
        reviewBtn.disabled = !canConfirm;
        reviewBtn.addEventListener('click', () => this.goToStep2());
        bar.appendChild(reviewBtn);
        el.appendChild(bar);
    },

    goToStep2() {
        this.righeStep2 = Object.entries(this.selections).map(([, s]) => ({
            varianteId: s.varianteId,
            articoloNome: s.articoloNome,
            taglia: s.taglia,
            prezzo: this.tipo === 'entrata' ? (s.prezzoAcquisto || '') : (s.prezzoVendita || ''),
            tassa_sociale: false,
            quantita: 1,
        }));
        this.step = 2;
        this.renderPage();
    },

    renderStep2(el) {
        // Summary card
        const card = document.createElement('div');
        card.className = 'app-card mx-3 mt-3';
        const tipo = document.createElement('span');
        tipo.className = 'badge-tipo ' + (this.tipo === 'uscita' ? 'badge-uscita' : 'badge-entrata');
        tipo.textContent = this.tipo;
        card.appendChild(tipo);

        [{ l: 'Data', v: U.formatDate(this.data_movimento) },
         { l: 'Socio', v: this.socio },
         { l: 'Note', v: this.note }]
        .filter(d => d.v).forEach(d => {
            const row = document.createElement('div');
            row.className = 'mt-2 fs-13';
            const lbl = document.createElement('span');
            lbl.className = 'text-mid';
            lbl.textContent = d.l + ': ';
            const val = document.createElement('span');
            val.className = 'fw-500';
            val.textContent = d.v;
            row.appendChild(lbl);
            row.appendChild(val);
            card.appendChild(row);
        });
        el.appendChild(card);

        // Articles card
        const artCard = document.createElement('div');
        artCard.className = 'app-card mx-3';
        const artTitle = document.createElement('div');
        artTitle.className = 'fw-semibold fs-13 mb-2';
        artTitle.textContent = 'Articoli';
        artCard.appendChild(artTitle);

        this.righeStep2.forEach((r, idx) => {
            const row = document.createElement('div');
            row.className = 'py-2' + (idx > 0 ? ' border-top' : '');

            // Name + size badge
            const top = document.createElement('div');
            top.className = 'd-flex align-items-center gap-2 mb-1';
            const name = document.createElement('span');
            name.className = 'fw-500 fs-14';
            name.textContent = r.articoloNome;
            const badge = document.createElement('span');
            badge.className = 'badge-tipo badge-uscita';
            badge.style.fontSize = '11px';
            badge.textContent = r.taglia;
            top.appendChild(name);
            top.appendChild(badge);
            row.appendChild(top);

            // Quantity
            const qtyRow = document.createElement('div');
            qtyRow.className = 'd-flex align-items-center gap-2 mb-1';
            const qtyLabel = document.createElement('span');
            qtyLabel.className = 'fs-12 text-mid';
            qtyLabel.textContent = 'Quantit\u00E0:';
            const qtyInput = document.createElement('input');
            qtyInput.type = 'number';
            qtyInput.className = 'form-control form-control-sm';
            qtyInput.style.width = '70px';
            qtyInput.min = '1';
            qtyInput.value = r.quantita;
            qtyInput.addEventListener('change', e => {
                r.quantita = Math.max(1, parseInt(e.target.value) || 1);
                this.saveState();
            });
            qtyRow.appendChild(qtyLabel);
            qtyRow.appendChild(qtyInput);
            row.appendChild(qtyRow);

            // Price + tassa sociale
            const priceRow = document.createElement('div');
            priceRow.className = 'd-flex align-items-center gap-2';
            const priceLabel = document.createElement('span');
            priceLabel.className = 'fs-12 text-mid';
            priceLabel.textContent = (this.tipo === 'entrata' ? 'Prezzo acquisto:' : 'Prezzo vendita:');
            const priceInput = document.createElement('input');
            priceInput.type = 'number';
            priceInput.className = 'form-control form-control-sm';
            priceInput.style.width = '100px';
            priceInput.step = '0.01';
            priceInput.value = r.prezzo;
            priceInput.disabled = r.tassa_sociale;
            priceInput.addEventListener('change', e => { r.prezzo = e.target.value; this.saveState(); });
            priceRow.appendChild(priceLabel);
            priceRow.appendChild(priceInput);

            if (this.tipo === 'uscita') {
                const tsLabel = document.createElement('label');
                tsLabel.className = 'fs-12 d-flex align-items-center gap-1 ms-auto';
                const tsCheck = document.createElement('input');
                tsCheck.type = 'checkbox';
                tsCheck.checked = r.tassa_sociale;
                tsCheck.addEventListener('change', e => {
                    r.tassa_sociale = e.target.checked;
                    if (e.target.checked) { r.prezzo = '0'; priceInput.value = '0'; priceInput.disabled = true; }
                    else { priceInput.disabled = false; }
                    this.saveState();
                });
                tsLabel.appendChild(tsCheck);
                tsLabel.appendChild(document.createTextNode(' Tassa soc.'));
                priceRow.appendChild(tsLabel);
            }
            row.appendChild(priceRow);
            artCard.appendChild(row);
        });
        el.appendChild(artCard);

        // Bottom bar
        const bar = document.createElement('div');
        bar.className = 'action-bar';
        const backBtn = document.createElement('button');
        backBtn.className = 'btn btn-ghost';
        backBtn.textContent = 'Modifica';
        backBtn.addEventListener('click', () => { this.step = 1; this.renderPage(); });
        bar.appendChild(backBtn);
        const submitBtn = document.createElement('button');
        submitBtn.className = 'btn btn-green flex-grow-1 fw-semibold';
        submitBtn.textContent = 'Registra';
        submitBtn.addEventListener('click', () => this.submit(false));
        bar.appendChild(submitBtn);
        el.appendChild(bar);
    },

    async submit(force) {
        const righe = this.righeStep2.map(r => {
            const riga = { variante_id: r.varianteId, quantita: r.quantita };
            if (this.tipo === 'entrata') {
                if (r.prezzo) riga.prezzo_acquisto = parseFloat(r.prezzo);
            } else {
                if (r.tassa_sociale) { riga.tassa_sociale = true; riga.prezzo_vendita = 0; }
                else if (r.prezzo) { riga.prezzo_vendita = parseFloat(r.prezzo); }
            }
            return riga;
        });
        const payload = {
            tipo: this.tipo, data_movimento: this.data_movimento,
            socio: this.socio || null,
            categoria_socio_id: this.categoria_socio_id ? parseInt(this.categoria_socio_id) : null,
            note: this.note || null, righe,
        };
        if (force) payload.force = true;
        const res = await API.post('/api/movimenti.php', payload);

        if (res.status === 409 && res.data.richiede_conferma) {
            this._showNegativeDialog(res.data.varianti_problematiche || []);
            return;
        }
        if (res.status === 201) {
            State.clear();
            this.resetForm();
            App.refreshProblemi();
            window.location.hash = '#magazzino';
        } else {
            alert('Errore: ' + (res.data.error || 'Errore sconosciuto'));
        }
    },

    _showNegativeDialog(varianti) {
        const backdrop = document.createElement('div');
        backdrop.className = 'bottom-sheet-backdrop';
        const sheet = document.createElement('div');
        sheet.className = 'bottom-sheet';
        const title = document.createElement('h5');
        title.className = 'fw-bold mb-3';
        title.textContent = 'Giacenza negativa';
        sheet.appendChild(title);
        const desc = document.createElement('p');
        desc.className = 'fs-13 text-mid mb-3';
        desc.textContent = 'Le seguenti varianti avranno giacenza negativa:';
        sheet.appendChild(desc);
        varianti.forEach(v => {
            const item = document.createElement('div');
            item.className = 'problema-item';
            item.textContent = (v.articolo || 'Variante ' + v.variante_id) + ' \u2014 giacenza risultante: ' + v.giacenza_risultante;
            sheet.appendChild(item);
        });
        const btns = document.createElement('div');
        btns.className = 'd-flex gap-2 mt-3';
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn btn-ghost flex-grow-1';
        cancelBtn.textContent = 'Annulla';
        cancelBtn.addEventListener('click', () => backdrop.remove());
        const proceedBtn = document.createElement('button');
        proceedBtn.className = 'btn btn-danger-outline flex-grow-1';
        proceedBtn.textContent = 'Procedi';
        proceedBtn.addEventListener('click', () => { backdrop.remove(); this.submit(true); });
        btns.appendChild(cancelBtn);
        btns.appendChild(proceedBtn);
        sheet.appendChild(btns);
        backdrop.appendChild(sheet);
        backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.remove(); });
        document.body.appendChild(backdrop);
    },

    resetForm() {
        this.step = 1; this.tipo = 'uscita'; this.data_movimento = U.today();
        this.socio = ''; this.categoria_socio_id = ''; this.note = '';
        this.selections = {}; this.righeStep2 = [];
    },

    saveState() {
        State.save({
            step: this.step, tipo: this.tipo, data_movimento: this.data_movimento,
            socio: this.socio, categoria_socio_id: this.categoria_socio_id,
            note: this.note, selections: this.selections, righeStep2: this.righeStep2,
        });
    },

    _updateReviewBtn() {
        const btn = document.getElementById('btn-review');
        if (!btn) return;
        const selCount = Object.keys(this.selections).length;
        const canConfirm = selCount > 0 && (this.tipo === 'entrata' || this.socio.trim());
        btn.disabled = !canConfirm;
    },

    _showAutocomplete(wrap, results, input) {
        this._hideAutocomplete(wrap);
        if (!results.length) return;
        const list = document.createElement('div');
        list.className = 'autocomplete-list';
        results.forEach(s => {
            const item = document.createElement('div');
            item.className = 'autocomplete-item';
            item.textContent = s;
            item.addEventListener('mousedown', () => { this.socio = s; input.value = s; this.saveState(); });
            list.appendChild(item);
        });
        wrap.appendChild(list);
    },

    _hideAutocomplete(wrap) {
        const existing = wrap.querySelector('.autocomplete-list');
        if (existing) existing.remove();
    },

    _formGroup(label, type, value, onChange, optional) {
        const group = document.createElement('div');
        group.className = 'mb-2';
        const lbl = document.createElement('label');
        lbl.className = 'form-label small fw-medium mb-1';
        lbl.textContent = label + ' ';
        if (optional) {
            const opt = document.createElement('span');
            opt.className = 'text-light';
            opt.textContent = '(' + optional + ')';
            lbl.appendChild(opt);
        }
        const input = document.createElement('input');
        input.type = type;
        input.className = 'form-control';
        input.value = value;
        if (type === 'date') input.max = U.today();
        input.addEventListener('change', e => onChange(e.target.value));
        group.appendChild(lbl);
        group.appendChild(input);
        return group;
    },
};
