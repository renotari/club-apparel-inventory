/**
 * Catalogo page — admin-only with 5 tabs.
 * All dynamic content uses textContent/DOM APIs for XSS safety.
 */
const Catalogo = {
    activeTab: 'articoli',
    articoli: [],
    marche: [],
    categorie: [],
    gruppiTaglie: [],
    categorieSoci: [],
    utenti: [],
    mapping: [],
    showInactive: false,
    selectedGruppo: null,

    async render() {
        const el = document.getElementById('page-catalogo');
        el.textContent = '';

        // Tab bar
        const tabs = document.createElement('div');
        tabs.className = 'cat-tabs';
        const tabDefs = [
            { id: 'articoli', label: 'Articoli' },
            { id: 'marche', label: 'Marche & Cat.' },
            { id: 'gruppi', label: 'Gruppi Taglie' },
            { id: 'categorie_soci', label: 'Cat. Soci' },
            { id: 'utenti', label: 'Utenti' },
        ];
        tabDefs.forEach(t => {
            const btn = document.createElement('button');
            btn.className = 'cat-tab' + (this.activeTab === t.id ? ' active' : '');
            btn.textContent = t.label;
            btn.addEventListener('click', () => { this.activeTab = t.id; this.render(); });
            tabs.appendChild(btn);
        });
        el.appendChild(tabs);

        const content = document.createElement('div');
        content.className = 'page-content';
        content.id = 'cat-content';
        el.appendChild(content);

        switch (this.activeTab) {
            case 'articoli': await this.renderArticoli(content); break;
            case 'marche': await this.renderMarche(content); break;
            case 'gruppi': await this.renderGruppi(content); break;
            case 'categorie_soci': await this.renderCategorieSoci(content); break;
            case 'utenti': await this.renderUtenti(content); break;
        }
    },

    // ===================== ARTICOLI TAB =====================
    async renderArticoli(el) {
        const [artData, marcheData, catData] = await Promise.all([
            API.getArticoli(),
            API.getMarche(true),
            API.getCategorie(true),
        ]);
        this.articoli = artData.articoli || [];
        this.marche = marcheData.marche || [];
        this.categorie = catData.categorie || [];

        // Toolbar
        const toolbar = document.createElement('div');
        toolbar.className = 'd-flex flex-wrap gap-2 mb-3 align-items-center';
        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-sm btn-accent';
        addBtn.textContent = '+ Nuovo articolo';
        addBtn.addEventListener('click', () => this._showArticoloForm());
        toolbar.appendChild(addBtn);
        el.appendChild(toolbar);

        // Table
        const table = document.createElement('table');
        table.className = 'data-table';
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        ['Ord.', 'Articolo', 'Codice', 'Marca', 'Prezzo Acq.', 'Prezzo Ven.', 'Stato', 'Azioni'].forEach(h => {
            const th = document.createElement('th');
            th.textContent = h;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        this.articoli.forEach(a => {
            const tr = document.createElement('tr');
            if (!a.attivo) tr.className = 'inactive';

            // Ordine with arrows
            const tdOrd = document.createElement('td');
            const upBtn = document.createElement('button');
            upBtn.className = 'btn btn-sm p-0 border-0';
            upBtn.textContent = '\u25B2';
            upBtn.addEventListener('click', () => this._moveArticolo(a.id, -1));
            const downBtn = document.createElement('button');
            downBtn.className = 'btn btn-sm p-0 border-0';
            downBtn.textContent = '\u25BC';
            downBtn.addEventListener('click', () => this._moveArticolo(a.id, 1));
            tdOrd.appendChild(upBtn);
            tdOrd.appendChild(downBtn);
            tr.appendChild(tdOrd);

            this._td(tr, a.nome);
            this._td(tr, a.codice, 'mono');
            this._td(tr, a.marca_nome);
            this._td(tr, a.prezzo_acquisto ? U.formatCHF(a.prezzo_acquisto) : '-');
            this._td(tr, a.prezzo_vendita ? U.formatCHF(a.prezzo_vendita) : '-');

            const tdStatus = document.createElement('td');
            const badge = document.createElement('span');
            badge.className = 'badge-status ' + (a.attivo ? 'badge-attivo' : 'badge-disattivo');
            badge.textContent = a.attivo ? 'Attivo' : 'Disattivo';
            tdStatus.appendChild(badge);
            tr.appendChild(tdStatus);

            const tdActions = document.createElement('td');
            const editBtn = document.createElement('button');
            editBtn.className = 'btn btn-sm btn-ghost me-1';
            editBtn.textContent = 'Modifica';
            editBtn.addEventListener('click', () => this._showArticoloForm(a));
            tdActions.appendChild(editBtn);

            if (a.attivo) {
                const deactBtn = document.createElement('button');
                deactBtn.className = 'btn btn-sm btn-danger-outline';
                deactBtn.textContent = 'Disattiva';
                deactBtn.addEventListener('click', () => this._deactivateArticolo(a));
                tdActions.appendChild(deactBtn);
            } else {
                const reactBtn = document.createElement('button');
                reactBtn.className = 'btn btn-sm btn-green';
                reactBtn.textContent = 'Riattiva';
                reactBtn.addEventListener('click', async () => {
                    await API.put('/api/articoli.php?id=' + a.id, { attivo: 1 });
                    this.render();
                });
                tdActions.appendChild(reactBtn);
            }
            tr.appendChild(tdActions);
            tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        el.appendChild(table);
    },

    async _moveArticolo(id, direction) {
        const idx = this.articoli.findIndex(a => a.id == id);
        if (idx < 0) return;
        const newOrdine = Math.max(0, (parseInt(this.articoli[idx].ordine_visualizzazione) || 0) + direction);
        await API.put('/api/articoli.php?id=' + id, { ordine_visualizzazione: newOrdine });
        this.render();
    },

    async _deactivateArticolo(a) {
        const res = await API.put('/api/articoli.php?id=' + a.id, { attivo: 0 });
        if (res.status === 409 && res.data.richiede_conferma) {
            if (confirm('Articolo ha giacenza ' + res.data.giacenza_totale + ' pezzi. Procedere?')) {
                await API.put('/api/articoli.php?id=' + a.id, { attivo: 0, force: true });
            }
        }
        this.render();
    },

    _showArticoloForm(existing) {
        const backdrop = document.createElement('div');
        backdrop.className = 'bottom-sheet-backdrop';
        const sheet = document.createElement('div');
        sheet.className = 'bottom-sheet';

        const title = document.createElement('h5');
        title.className = 'fw-bold mb-3';
        title.textContent = existing ? 'Modifica articolo' : 'Nuovo articolo';
        sheet.appendChild(title);

        const fields = {
            nome: existing ? existing.nome : '',
            codice: existing ? existing.codice : '',
            marca_id: existing ? existing.marca_id : '',
            categoria_id: existing ? existing.categoria_id : '',
            gruppo_taglie_id: existing ? existing.gruppo_taglie_id : '',
            prezzo_acquisto: existing ? existing.prezzo_acquisto : '',
            prezzo_vendita: existing ? existing.prezzo_vendita : '',
        };

        const addField = (label, key, type) => {
            const grp = document.createElement('div');
            grp.className = 'mb-2';
            const lbl = document.createElement('label');
            lbl.className = 'form-label small fw-medium';
            lbl.textContent = label;
            const input = document.createElement('input');
            input.type = type || 'text';
            input.className = 'form-control';
            input.value = fields[key] || '';
            if (type === 'number') input.step = '0.01';
            input.addEventListener('input', e => fields[key] = e.target.value);
            grp.appendChild(lbl);
            grp.appendChild(input);
            sheet.appendChild(grp);
        };

        const addSelect = (label, key, options) => {
            const grp = document.createElement('div');
            grp.className = 'mb-2';
            const lbl = document.createElement('label');
            lbl.className = 'form-label small fw-medium';
            lbl.textContent = label;
            const sel = document.createElement('select');
            sel.className = 'form-select';
            const def = document.createElement('option');
            def.value = '';
            def.textContent = '\u2014';
            sel.appendChild(def);
            options.forEach(o => {
                const opt = document.createElement('option');
                opt.value = o.id;
                opt.textContent = o.nome;
                if (String(o.id) === String(fields[key])) opt.selected = true;
                sel.appendChild(opt);
            });
            sel.addEventListener('change', e => fields[key] = e.target.value);
            grp.appendChild(lbl);
            grp.appendChild(sel);
            sheet.appendChild(grp);
        };

        addField('Nome', 'nome');
        addField('Codice', 'codice');
        addSelect('Marca', 'marca_id', this.marche);
        addSelect('Categoria', 'categoria_id', this.categorie);
        addField('Prezzo acquisto', 'prezzo_acquisto', 'number');
        addField('Prezzo vendita', 'prezzo_vendita', 'number');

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
            const payload = {};
            Object.entries(fields).forEach(([k, v]) => { if (v !== '' && v !== null) payload[k] = v; });
            if (payload.prezzo_acquisto) payload.prezzo_acquisto = parseFloat(payload.prezzo_acquisto);
            if (payload.prezzo_vendita) payload.prezzo_vendita = parseFloat(payload.prezzo_vendita);

            let res;
            if (existing) {
                res = await API.put('/api/articoli.php?id=' + existing.id, payload);
            } else {
                res = await API.post('/api/articoli.php', payload);
            }
            if (res.status >= 400) {
                alert('Errore: ' + (res.data.error || 'Errore'));
                return;
            }
            backdrop.remove();
            this.render();
        });
        btns.appendChild(cancelBtn);
        btns.appendChild(saveBtn);
        sheet.appendChild(btns);

        backdrop.appendChild(sheet);
        backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.remove(); });
        document.body.appendChild(backdrop);
    },

    // ===================== MARCHE & CATEGORIE TAB =====================
    async renderMarche(el) {
        const [marcheData, catData] = await Promise.all([
            API.getMarche(true),
            API.getCategorie(true),
        ]);
        this.marche = marcheData.marche || [];
        this.categorie = catData.categorie || [];

        const grid = document.createElement('div');
        grid.className = 'd-flex flex-wrap gap-3';

        grid.appendChild(this._buildSmallTable('Marche', this.marche, '/api/marche.php'));
        grid.appendChild(this._buildSmallTable('Categorie', this.categorie, '/api/categorie.php'));

        el.appendChild(grid);
    },

    _buildSmallTable(title, items, endpoint) {
        const wrap = document.createElement('div');
        wrap.style.flex = '1';
        wrap.style.minWidth = '280px';

        const header = document.createElement('div');
        header.className = 'd-flex justify-content-between align-items-center mb-2';
        const h = document.createElement('h6');
        h.className = 'fw-bold m-0';
        h.textContent = title;
        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-sm btn-accent';
        addBtn.textContent = '+ Nuova';
        addBtn.addEventListener('click', () => {
            const name = prompt('Nome:');
            if (name) {
                API.post(endpoint, { nome: name }).then(() => this.render());
            }
        });
        header.appendChild(h);
        header.appendChild(addBtn);
        wrap.appendChild(header);

        const table = document.createElement('table');
        table.className = 'data-table';
        const thead = document.createElement('thead');
        const tr = document.createElement('tr');
        ['Nome', 'Stato', 'Azioni'].forEach(h => { const th = document.createElement('th'); th.textContent = h; tr.appendChild(th); });
        thead.appendChild(tr);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        items.forEach(item => {
            const row = document.createElement('tr');
            if (!item.attiva) row.className = 'inactive';
            this._td(row, item.nome);
            const tdStatus = document.createElement('td');
            const badge = document.createElement('span');
            badge.className = 'badge-status ' + (item.attiva ? 'badge-attivo' : 'badge-disattivo');
            badge.textContent = item.attiva ? 'Attiva' : 'Disattiva';
            tdStatus.appendChild(badge);
            row.appendChild(tdStatus);

            const tdAct = document.createElement('td');
            if (item.attiva) {
                const btn = document.createElement('button');
                btn.className = 'btn btn-sm btn-danger-outline';
                btn.textContent = 'Disattiva';
                btn.addEventListener('click', async () => {
                    const res = await API.del(endpoint + '?id=' + item.id);
                    if (res.status === 409) alert(res.data.error);
                    this.render();
                });
                tdAct.appendChild(btn);
            } else {
                const btn = document.createElement('button');
                btn.className = 'btn btn-sm btn-green';
                btn.textContent = 'Riattiva';
                btn.addEventListener('click', async () => {
                    await API.put(endpoint + '?id=' + item.id, { attiva: 1 });
                    this.render();
                });
                tdAct.appendChild(btn);
            }
            row.appendChild(tdAct);
            tbody.appendChild(row);
        });
        table.appendChild(tbody);
        wrap.appendChild(table);
        return wrap;
    },

    // ===================== GRUPPI TAGLIE TAB =====================
    async renderGruppi(el) {
        const data = await API.getGruppiTaglie();
        this.gruppiTaglie = data.gruppi_taglie || [];
        if (!this.selectedGruppo && this.gruppiTaglie.length) {
            this.selectedGruppo = this.gruppiTaglie[0].id;
        }

        const layout = document.createElement('div');
        layout.className = 'd-flex gap-3';

        // Sidebar
        const sidebar = document.createElement('div');
        sidebar.style.width = '200px';
        sidebar.style.flexShrink = '0';
        this.gruppiTaglie.forEach(g => {
            const item = document.createElement('div');
            item.className = 'app-card p-2 mb-1 cursor-pointer';
            item.style.cursor = 'pointer';
            if (g.id == this.selectedGruppo) {
                item.style.borderColor = 'var(--c-accent)';
                item.style.background = 'var(--c-accent-light)';
            }
            const name = document.createElement('div');
            name.className = 'fw-semibold fs-13';
            name.textContent = g.nome;
            item.appendChild(name);
            item.addEventListener('click', () => { this.selectedGruppo = g.id; this.render(); });
            sidebar.appendChild(item);
        });

        // Add new group button
        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-sm btn-ghost w-100 mt-2';
        addBtn.textContent = '+ Nuovo gruppo';
        addBtn.addEventListener('click', () => {
            const name = prompt('Nome gruppo:');
            if (name) API.post('/api/gruppi_taglie.php', { nome: name }).then(() => this.render());
        });
        sidebar.appendChild(addBtn);
        layout.appendChild(sidebar);

        // Detail
        const detail = document.createElement('div');
        detail.style.flex = '1';
        const gruppo = this.gruppiTaglie.find(g => g.id == this.selectedGruppo);
        if (gruppo) {
            const taglieCard = document.createElement('div');
            taglieCard.className = 'app-card';
            const taglieTitle = document.createElement('div');
            taglieTitle.className = 'fw-semibold fs-13 mb-2';
            taglieTitle.textContent = 'Taglie';
            taglieCard.appendChild(taglieTitle);
            const badges = document.createElement('div');
            badges.className = 'd-flex flex-wrap gap-2';
            (gruppo.taglie || []).forEach(t => {
                const b = document.createElement('span');
                b.className = 'badge-tipo badge-uscita';
                b.textContent = t.etichetta;
                badges.appendChild(b);
            });
            taglieCard.appendChild(badges);

            // Add taglia
            const addTagliaBtn = document.createElement('button');
            addTagliaBtn.className = 'btn btn-sm btn-ghost mt-2';
            addTagliaBtn.textContent = '+ Aggiungi taglia';
            addTagliaBtn.addEventListener('click', () => {
                const etichetta = prompt('Etichetta taglia:');
                if (etichetta) {
                    const ord = (gruppo.taglie || []).length + 1;
                    API.post('/api/gruppi_taglie.php', {
                        action: 'add_taglia',
                        gruppo_id: gruppo.id,
                        etichetta,
                        ordinamento: ord,
                    }).then(() => this.render());
                }
            });
            taglieCard.appendChild(addTagliaBtn);
            detail.appendChild(taglieCard);
        }
        layout.appendChild(detail);
        el.appendChild(layout);
    },

    // ===================== CATEGORIE SOCI TAB =====================
    async renderCategorieSoci(el) {
        const data = await API.getCategorieSoci();
        this.categorieSoci = data.categorie_soci || [];

        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-sm btn-accent mb-2';
        addBtn.textContent = '+ Nuova categoria';
        addBtn.addEventListener('click', () => {
            const nome = prompt('Nome categoria:');
            if (nome) {
                const ord = this.categorieSoci.length + 1;
                API.post('/api/categorie_soci.php', { nome, ordinamento: ord }).then(() => this.render());
            }
        });
        el.appendChild(addBtn);

        const table = document.createElement('table');
        table.className = 'data-table';
        const thead = document.createElement('thead');
        const tr = document.createElement('tr');
        ['Ord.', 'Nome', 'Stato', 'Azioni'].forEach(h => { const th = document.createElement('th'); th.textContent = h; tr.appendChild(th); });
        thead.appendChild(tr);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        this.categorieSoci.forEach(c => {
            const row = document.createElement('tr');
            if (!c.attiva) row.className = 'inactive';

            const tdOrd = document.createElement('td');
            const upBtn = document.createElement('button');
            upBtn.className = 'btn btn-sm p-0 border-0';
            upBtn.textContent = '\u25B2';
            upBtn.addEventListener('click', async () => {
                await API.put('/api/categorie_soci.php?id=' + c.id, { ordinamento: (c.ordinamento || 0) - 1 });
                this.render();
            });
            const downBtn = document.createElement('button');
            downBtn.className = 'btn btn-sm p-0 border-0';
            downBtn.textContent = '\u25BC';
            downBtn.addEventListener('click', async () => {
                await API.put('/api/categorie_soci.php?id=' + c.id, { ordinamento: (c.ordinamento || 0) + 1 });
                this.render();
            });
            tdOrd.appendChild(upBtn);
            tdOrd.appendChild(downBtn);
            row.appendChild(tdOrd);

            this._td(row, c.nome);

            const tdStatus = document.createElement('td');
            const badge = document.createElement('span');
            badge.className = 'badge-status ' + (c.attiva ? 'badge-attivo' : 'badge-disattivo');
            badge.textContent = c.attiva ? 'Attiva' : 'Disattiva';
            tdStatus.appendChild(badge);
            row.appendChild(tdStatus);

            const tdAct = document.createElement('td');
            if (c.attiva) {
                const btn = document.createElement('button');
                btn.className = 'btn btn-sm btn-danger-outline';
                btn.textContent = 'Disattiva';
                btn.addEventListener('click', async () => {
                    const res = await API.del('/api/categorie_soci.php?id=' + c.id);
                    if (res.status === 409) alert(res.data.error);
                    this.render();
                });
                tdAct.appendChild(btn);
            }
            row.appendChild(tdAct);
            tbody.appendChild(row);
        });
        table.appendChild(tbody);
        el.appendChild(table);
    },

    // ===================== UTENTI TAB =====================
    async renderUtenti(el) {
        const data = await API.getUtenti();
        this.utenti = data.utenti || [];

        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-sm btn-accent mb-2';
        addBtn.textContent = '+ Nuovo utente';
        addBtn.addEventListener('click', () => this._showUserForm());
        el.appendChild(addBtn);

        const table = document.createElement('table');
        table.className = 'data-table';
        const thead = document.createElement('thead');
        const tr = document.createElement('tr');
        ['Username', 'Ruolo', 'Registrato', 'Stato', 'Azioni'].forEach(h => { const th = document.createElement('th'); th.textContent = h; tr.appendChild(th); });
        thead.appendChild(tr);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        this.utenti.forEach(u => {
            const row = document.createElement('tr');
            this._td(row, u.username, 'mono');

            const tdRole = document.createElement('td');
            const roleBadge = document.createElement('span');
            roleBadge.className = 'badge-status';
            roleBadge.style.background = u.role === 'admin' ? 'var(--c-accent-light)' : 'var(--c-bg)';
            roleBadge.style.color = u.role === 'admin' ? 'var(--c-accent)' : 'var(--c-text-mid)';
            roleBadge.textContent = u.role === 'admin' ? 'Admin' : 'Magazziniere';
            tdRole.appendChild(roleBadge);
            row.appendChild(tdRole);

            this._td(row, u.registered ? U.formatDate(u.registered) : '-');

            const tdStatus = document.createElement('td');
            const statusBadge = document.createElement('span');
            statusBadge.className = 'badge-status ' + (u.status == 0 ? 'badge-attivo' : 'badge-disattivo');
            statusBadge.textContent = u.status == 0 ? 'Attivo' : 'Disattivo';
            tdStatus.appendChild(statusBadge);
            row.appendChild(tdStatus);

            const tdAct = document.createElement('td');
            const resetBtn = document.createElement('button');
            resetBtn.className = 'btn btn-sm btn-ghost me-1';
            resetBtn.textContent = 'Reset pwd';
            resetBtn.addEventListener('click', () => {
                const pwd = prompt('Nuova password:');
                if (pwd) API.put('/api/utenti.php?id=' + u.id, { password: pwd }).then(() => alert('Password aggiornata'));
            });
            tdAct.appendChild(resetBtn);

            if (u.id != API.userId) {
                const deactBtn = document.createElement('button');
                deactBtn.className = 'btn btn-sm btn-danger-outline';
                deactBtn.textContent = u.status == 0 ? 'Disattiva' : 'Riattiva';
                deactBtn.addEventListener('click', async () => {
                    if (u.status == 0) await API.del('/api/utenti.php?id=' + u.id);
                    else await API.put('/api/utenti.php?id=' + u.id, { status: 0 });
                    this.render();
                });
                tdAct.appendChild(deactBtn);
            }
            row.appendChild(tdAct);
            tbody.appendChild(row);
        });
        table.appendChild(tbody);
        el.appendChild(table);
    },

    _showUserForm() {
        const backdrop = document.createElement('div');
        backdrop.className = 'bottom-sheet-backdrop';
        const sheet = document.createElement('div');
        sheet.className = 'bottom-sheet';

        const title = document.createElement('h5');
        title.className = 'fw-bold mb-3';
        title.textContent = 'Nuovo utente';
        sheet.appendChild(title);

        const fields = { username: '', password: '', role: 'magazziniere' };

        ['Username', 'Password'].forEach(label => {
            const grp = document.createElement('div');
            grp.className = 'mb-2';
            const lbl = document.createElement('label');
            lbl.className = 'form-label small fw-medium';
            lbl.textContent = label;
            const input = document.createElement('input');
            input.type = label === 'Password' ? 'password' : 'text';
            input.className = 'form-control';
            input.addEventListener('input', e => fields[label.toLowerCase()] = e.target.value);
            grp.appendChild(lbl);
            grp.appendChild(input);
            sheet.appendChild(grp);
        });

        const roleGrp = document.createElement('div');
        roleGrp.className = 'mb-2';
        const roleLbl = document.createElement('label');
        roleLbl.className = 'form-label small fw-medium';
        roleLbl.textContent = 'Ruolo';
        const roleSel = document.createElement('select');
        roleSel.className = 'form-select';
        ['magazziniere', 'admin'].forEach(r => {
            const opt = document.createElement('option');
            opt.value = r;
            opt.textContent = r.charAt(0).toUpperCase() + r.slice(1);
            roleSel.appendChild(opt);
        });
        roleSel.addEventListener('change', e => fields.role = e.target.value);
        roleGrp.appendChild(roleLbl);
        roleGrp.appendChild(roleSel);
        sheet.appendChild(roleGrp);

        const btns = document.createElement('div');
        btns.className = 'd-flex gap-2 mt-3';
        const cancelBtn = document.createElement('button');
        cancelBtn.className = 'btn btn-ghost flex-grow-1';
        cancelBtn.textContent = 'Annulla';
        cancelBtn.addEventListener('click', () => backdrop.remove());
        const saveBtn = document.createElement('button');
        saveBtn.className = 'btn btn-accent flex-grow-1';
        saveBtn.textContent = 'Crea';
        saveBtn.addEventListener('click', async () => {
            const res = await API.post('/api/utenti.php', fields);
            if (res.status >= 400) { alert(res.data.error || 'Errore'); return; }
            backdrop.remove();
            this.render();
        });
        btns.appendChild(cancelBtn);
        btns.appendChild(saveBtn);
        sheet.appendChild(btns);

        backdrop.appendChild(sheet);
        backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.remove(); });
        document.body.appendChild(backdrop);
    },

    // ===================== HELPERS =====================
    _td(tr, text, extraClass) {
        const td = document.createElement('td');
        if (extraClass) td.className = extraClass;
        td.textContent = text;
        tr.appendChild(td);
        return td;
    },
};
