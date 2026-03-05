import { useState } from "react";

// ── palette & helpers ──────────────────────────────────────────────
const C = {
  bg: "#F7F8FA",
  surface: "#FFFFFF",
  border: "#E2E6ED",
  primary: "#1A3A5C",
  accent: "#2F7BE8",
  accentLight: "#EBF3FF",
  green: "#1A9E6B",
  greenLight: "#E6F7F1",
  red: "#D94040",
  redLight: "#FDEAEA",
  yellow: "#E8A000",
  yellowLight: "#FFF8E1",
  text: "#1C2535",
  textMid: "#5A6478",
  textLight: "#9BA3B2",
};

const badge = (text, color, bg) => (
  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", padding: "2px 8px", borderRadius: 99, background: bg, color, textTransform: "uppercase" }}>
    {text}
  </span>
);

const Pill = ({ children, active, onClick }) => (
  <button onClick={onClick} style={{
    padding: "8px 20px", border: "none", borderRadius: 8, cursor: "pointer", fontFamily: "inherit",
    fontSize: 14, fontWeight: 600, letterSpacing: "0.01em", transition: "all .15s",
    background: active ? C.primary : "transparent",
    color: active ? "#fff" : C.textMid,
  }}>{children}</button>
);

const Btn = ({ children, variant = "primary", small, onClick }) => {
  const styles = {
    primary: { background: C.accent, color: "#fff", border: "none" },
    ghost: { background: "transparent", color: C.accent, border: `1.5px solid ${C.accent}` },
    danger: { background: "transparent", color: C.red, border: `1.5px solid ${C.red}` },
    neutral: { background: C.bg, color: C.text, border: `1.5px solid ${C.border}` },
  };
  return (
    <button onClick={onClick} style={{
      ...styles[variant], borderRadius: 7, padding: small ? "4px 12px" : "8px 16px",
      fontSize: small ? 12 : 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
      display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap",
    }}>{children}</button>
  );
};

const Input = ({ placeholder, value, onChange, style = {} }) => (
  <input placeholder={placeholder} value={value} onChange={onChange} style={{
    border: `1.5px solid ${C.border}`, borderRadius: 7, padding: "8px 12px",
    fontSize: 13, color: C.text, background: C.surface, fontFamily: "inherit",
    outline: "none", ...style,
  }} />
);

const Select = ({ options, style = {} }) => (
  <select style={{
    border: `1.5px solid ${C.border}`, borderRadius: 7, padding: "8px 12px",
    fontSize: 13, color: C.text, background: C.surface, fontFamily: "inherit",
    outline: "none", ...style,
  }}>
    {options.map(o => <option key={o}>{o}</option>)}
  </select>
);

const Card = ({ children, style = {} }) => (
  <div style={{ background: C.surface, border: `1.5px solid ${C.border}`, borderRadius: 12, ...style }}>
    {children}
  </div>
);

const SectionHeader = ({ title, action }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: `1.5px solid ${C.border}` }}>
    <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{title}</span>
    {action}
  </div>
);

const TH = ({ children, w }) => (
  <th style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: C.textLight, letterSpacing: "0.06em", textTransform: "uppercase", width: w, whiteSpace: "nowrap" }}>
    {children}
  </th>
);
const TD = ({ children, style = {} }) => (
  <td style={{ padding: "12px 16px", fontSize: 13, color: C.text, borderTop: `1px solid ${C.border}`, ...style }}>
    {children}
  </td>
);

// ── TAB 1: ARTICOLI ───────────────────────────────────────────────
const articoli = [
  { id: 1, ord: 1, codice: "33.26.370.BB", nome: "Maglia Estiva Uomo", marca: "Assos", categoria: "Maglie", gruppo: "Alpha S-XXL", prezzo: 65.00, attivo: true },
  { id: 2, ord: 2, codice: "33.26.374.BB", nome: "Maglia Estiva Donna", marca: "Assos", categoria: "Maglie", gruppo: "Alpha XS-XL", prezzo: 65.00, attivo: true },
  { id: 3, ord: 3, codice: "33.16.189.99", nome: "Pantaloncini Summer Uomo", marca: "Assos", categoria: "Pantaloncini", gruppo: "Alpha S-XXL", prezzo: 65.00, attivo: true },
  { id: 4, ord: 4, codice: "33.16.209.99", nome: "Pantaloncini Summer Donna", marca: "Assos", categoria: "Pantaloncini", gruppo: "Alpha XS-XL", prezzo: 65.00, attivo: true },
  { id: 5, ord: 5, codice: "CAL-ASSOS-01", nome: "Calze Assos", marca: "Assos", categoria: "Calze", gruppo: "Calze EU 36-46", prezzo: 8.00, attivo: true },
  { id: 6, ord: 6, codice: "33.26.434.BB", nome: "Giacca Primavera Unisex", marca: "Assos", categoria: "Giacche", gruppo: "Alpha S-XXL", prezzo: 80.00, attivo: true },
  { id: 7, ord: 7, codice: "33.36.306.99", nome: "Giacca Inverno Unisex", marca: "Assos", categoria: "Giacche", gruppo: "Alpha S-XXL", prezzo: 115.00, attivo: true },
  { id: 8, ord: 8, codice: "GUA-EST-01", nome: "Guanti Estivi Assos", marca: "Assos", categoria: "Guanti", gruppo: "Guanti XS-XL", prezzo: 24.00, attivo: true },
  { id: 9, ord: 9, codice: "ARX-BDC-01", nome: "ARX Plus BDC", marca: "Assos", categoria: "Pantaloncini", gruppo: "Alpha S-XXL", prezzo: 65.00, attivo: false },
];

function TabArticoli() {
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const filtered = articoli.filter(a =>
    (showInactive || a.attivo) &&
    (a.nome.toLowerCase().includes(search.toLowerCase()) || a.marca.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* toolbar */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <Input placeholder="Cerca articolo o marca…" value={search} onChange={e => setSearch(e.target.value)} style={{ width: 260 }} />
        <Select options={["Tutte le categorie", "Maglie", "Pantaloncini", "Calze", "Giacche", "Guanti"]} />
        <Select options={["Tutte le marche", "Assos", "Decathlon"]} />
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: C.textMid, cursor: "pointer", marginLeft: 4 }}>
          <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} />
          Mostra disattivati
        </label>
        <div style={{ marginLeft: "auto" }}>
          <Btn>＋ Nuovo articolo</Btn>
        </div>
      </div>

      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: C.bg }}>
            <tr>
              <TH w={40}>Ord.</TH>
              <TH>Articolo</TH>
              <TH>Codice</TH>
              <TH>Marca</TH>
              <TH>Categoria</TH>
              <TH>Gruppo taglie</TH>
              <TH>Prezzo</TH>
              <TH>Stato</TH>
              <TH></TH>
            </tr>
          </thead>
          <tbody>
            {filtered.map(a => (
              <tr key={a.id} style={{ background: a.attivo ? C.surface : "#FAFAFA" }}>
                <TD style={{ color: C.textLight, fontSize: 12 }}>
                  <span style={{ display: "flex", flexDirection: "column", gap: 1, alignItems: "center" }}>
                    <span style={{ cursor: "pointer", lineHeight: 1, color: C.textLight }}>▲</span>
                    <span style={{ fontWeight: 700 }}>{a.ord}</span>
                    <span style={{ cursor: "pointer", lineHeight: 1, color: C.textLight }}>▼</span>
                  </span>
                </TD>
                <TD><span style={{ fontWeight: 600, color: a.attivo ? C.text : C.textLight }}>{a.nome}</span></TD>
                <TD style={{ color: C.textMid, fontFamily: "monospace", fontSize: 12 }}>{a.codice}</TD>
                <TD>{a.marca}</TD>
                <TD>{a.categoria}</TD>
                <TD>
                  <span style={{ fontSize: 12, background: C.accentLight, color: C.accent, padding: "2px 8px", borderRadius: 99, fontWeight: 600 }}>
                    {a.gruppo}
                  </span>
                </TD>
                <TD style={{ fontWeight: 600 }}>{a.prezzo.toFixed(2)} CHF</TD>
                <TD>{a.attivo ? badge("Attivo", C.green, C.greenLight) : badge("Disattivo", C.textLight, C.bg)}</TD>
                <TD>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn variant="ghost" small>Modifica</Btn>
                    {a.attivo
                      ? <Btn variant="danger" small>Disattiva</Btn>
                      : <Btn variant="neutral" small>Riattiva</Btn>}
                  </div>
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div style={{ fontSize: 12, color: C.textLight }}>
        {filtered.length} articoli · L'ordine determina la sequenza nella griglia di registrazione movimenti
      </div>
    </div>
  );
}

// ── TAB 2: MARCHE & CATEGORIE ──────────────────────────────────────
function TabMarcheCategorie() {
  const marche = [
    { id: 1, nome: "Assos", articoli: 24, attiva: true },
    { id: 2, nome: "Decathlon", articoli: 4, attiva: true },
    { id: 3, nome: "Nike", articoli: 0, attiva: false },
  ];
  const categorie = [
    { id: 1, nome: "Maglie", articoli: 6, attiva: true },
    { id: 2, nome: "Pantaloncini", articoli: 5, attiva: true },
    { id: 3, nome: "Calze", articoli: 2, attiva: true },
    { id: 4, nome: "Giacche", articoli: 3, attiva: true },
    { id: 5, nome: "Guanti", articoli: 4, attiva: true },
    { id: 6, nome: "Accessori", articoli: 0, attiva: false },
  ];

  const SmallTable = ({ title, rows, action }) => (
    <Card>
      <SectionHeader title={title} action={action} />
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead style={{ background: C.bg }}>
          <tr>
            <TH>Nome</TH>
            <TH>Articoli attivi</TH>
            <TH>Stato</TH>
            <TH></TH>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id}>
              <TD><span style={{ fontWeight: 600 }}>{r.nome}</span></TD>
              <TD style={{ color: C.textMid }}>{r.articoli}</TD>
              <TD>{r.attiva ? badge("Attiva", C.green, C.greenLight) : badge("Disattiva", C.textLight, C.bg)}</TD>
              <TD>
                <div style={{ display: "flex", gap: 6 }}>
                  <Btn variant="ghost" small>Modifica</Btn>
                  {r.articoli > 0
                    ? <Btn variant="neutral" small disabled style={{ opacity: 0.4, cursor: "not-allowed" }}>Disattiva</Btn>
                    : r.attiva
                      ? <Btn variant="danger" small>Disattiva</Btn>
                      : <Btn variant="neutral" small>Riattiva</Btn>
                  }
                </div>
              </TD>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
      <SmallTable title="Marche" rows={marche} action={<Btn small>＋ Nuova marca</Btn>} />
      <SmallTable title="Categorie" rows={categorie} action={<Btn small>＋ Nuova categoria</Btn>} />
      <div style={{ gridColumn: "1/-1", fontSize: 12, color: C.textLight }}>
        ⓘ Non è possibile disattivare una marca o categoria con articoli attivi associati.
      </div>
    </div>
  );
}

// ── TAB 3: GRUPPI TAGLIE ──────────────────────────────────────────
function TabGruppiTaglie() {
  const [selected, setSelected] = useState(0);
  const gruppi = [
    { id: 1, nome: "Alpha S-XXL", tipo: "alpha", articoli: 14, taglie: ["S", "M", "L", "XL", "XXL"] },
    { id: 2, nome: "Alpha XS-XL", tipo: "alpha", articoli: 6, taglie: ["XS", "S", "M", "L", "XL"] },
    { id: 3, nome: "Alpha Bambino", tipo: "alpha", articoli: 4, taglie: ["B-XS", "B-S", "B-M", "B-L", "B-XL"] },
    { id: 4, nome: "Calze EU 36-46", tipo: "numeric", articoli: 2, taglie: ["36-38", "39-41", "42-44", "45-46"] },
    { id: 5, nome: "Guanti XS-XL", tipo: "alpha", articoli: 2, taglie: ["XS", "S", "M", "L", "XL"] },
  ];
  const mappings = [
    { marca: "Assos", categoria: "Maglie", gruppo: "Alpha S-XXL" },
    { marca: "Assos", categoria: "Pantaloncini", gruppo: "Alpha S-XXL" },
    { marca: "Assos", categoria: "Giacche", gruppo: "Alpha S-XXL" },
    { marca: "Assos", categoria: "Calze", gruppo: "Calze EU 36-46" },
    { marca: "Assos", categoria: "Guanti", gruppo: "Guanti XS-XL" },
    { marca: "Decathlon", categoria: "Pantaloncini", gruppo: "Alpha S-XXL" },
  ];

  const g = gruppi[selected];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 20 }}>
      {/* lista gruppi */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Gruppi taglie</span>
          <Btn small>＋ Nuovo</Btn>
        </div>
        {gruppi.map((gr, i) => (
          <div key={gr.id} onClick={() => setSelected(i)} style={{
            padding: "10px 14px", borderRadius: 8, cursor: "pointer", border: `1.5px solid ${selected === i ? C.accent : C.border}`,
            background: selected === i ? C.accentLight : C.surface, transition: "all .12s",
          }}>
            <div style={{ fontWeight: 600, fontSize: 13, color: selected === i ? C.accent : C.text }}>{gr.nome}</div>
            <div style={{ fontSize: 11, color: C.textLight, marginTop: 2 }}>{gr.articoli} articoli · {gr.tipo}</div>
          </div>
        ))}
      </div>

      {/* dettaglio gruppo selezionato */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Card>
          <SectionHeader title={`Taglie — ${g.nome}`} action={<Btn small>＋ Aggiungi taglia</Btn>} />
          <div style={{ padding: "16px 20px" }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {g.taglie.map((t, i) => (
                <div key={t} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, border: `1.5px solid ${C.border}`, background: C.bg }}>
                  <span style={{ fontSize: 12, color: C.textLight, fontWeight: 600 }}>{i + 1}</span>
                  <span style={{ fontWeight: 700, fontSize: 14, color: C.text }}>{t}</span>
                  <button style={{ marginLeft: 4, background: "none", border: "none", cursor: "pointer", color: C.textLight, fontSize: 14, lineHeight: 1 }}>×</button>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: C.textLight }}>
              ⓘ Aggiungere una taglia creerà automaticamente le varianti su tutti gli articoli che usano questo gruppo.
            </div>
          </div>
        </Card>

        <Card>
          <SectionHeader title="Mapping marca+categoria → questo gruppo" action={<Btn small>＋ Aggiungi mapping</Btn>} />
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: C.bg }}>
              <tr><TH>Marca</TH><TH>Categoria</TH><TH></TH></tr>
            </thead>
            <tbody>
              {mappings.filter(m => m.gruppo === g.nome).map((m, i) => (
                <tr key={i}>
                  <TD>{m.marca}</TD>
                  <TD>{m.categoria}</TD>
                  <TD><Btn variant="danger" small>Rimuovi</Btn></TD>
                </tr>
              ))}
              {mappings.filter(m => m.gruppo === g.nome).length === 0 && (
                <tr><TD style={{ color: C.textLight }} colSpan={3}>Nessun mapping configurato</TD></tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

// ── TAB 4: CATEGORIE SOCI ─────────────────────────────────────────
function TabCategorieSoci() {
  const [categorie, setCategorie] = useState([
    { id: 1, nome: "U7",               ord: 1, attiva: true },
    { id: 2, nome: "U9",               ord: 2, attiva: true },
    { id: 3, nome: "U11",              ord: 3, attiva: true },
    { id: 4, nome: "U13",              ord: 4, attiva: true },
    { id: 5, nome: "U15",              ord: 5, attiva: true },
    { id: 6, nome: "U17",             ord: 6, attiva: true },
    { id: 7, nome: "U19",             ord: 7, attiva: true },
    { id: 8, nome: "Adulti",           ord: 8, attiva: true },
    { id: 9, nome: "Soci sostenitori", ord: 9, attiva: true },
    { id:10, nome: "Altro",            ord:10, attiva: true },
  ]);

  const move = (id, dir) => {
    setCategorie(prev => {
      const arr = [...prev].sort((a, b) => a.ord - b.ord);
      const i = arr.findIndex(c => c.id === id);
      const j = i + dir;
      if (j < 0 || j >= arr.length) return prev;
      const tmp = arr[i].ord; arr[i].ord = arr[j].ord; arr[j].ord = tmp;
      return [...arr];
    });
  };

  const sorted = [...categorie].sort((a, b) => a.ord - b.ord);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 640 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 13, color: C.textMid }}>
          Le categorie appaiono nel dropdown del form Movimento nell'ordine configurato qui.
        </span>
        <Btn>＋ Nuova categoria</Btn>
      </div>

      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: C.bg }}>
            <tr>
              <TH w={60}>Ordine</TH>
              <TH>Nome</TH>
              <TH>Stato</TH>
              <TH></TH>
            </tr>
          </thead>
          <tbody>
            {sorted.map(cat => (
              <tr key={cat.id} style={{ background: cat.attiva ? C.surface : "#FAFAFA" }}>
                <TD>
                  <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                    <button onClick={() => move(cat.id, -1)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: C.textLight, fontSize: 13, lineHeight: 1, padding: "1px 4px" }}>▲</button>
                    <span style={{ fontWeight: 700, fontSize: 12, color: C.textLight }}>{cat.ord}</span>
                    <button onClick={() => move(cat.id, 1)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: C.textLight, fontSize: 13, lineHeight: 1, padding: "1px 4px" }}>▼</button>
                  </span>
                </TD>
                <TD><span style={{ fontWeight: 600 }}>{cat.nome}</span></TD>
                <TD>{cat.attiva ? badge("Attiva", C.green, C.greenLight) : badge("Disattiva", C.textLight, C.bg)}</TD>
                <TD>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn variant="ghost" small>Modifica</Btn>
                    {cat.attiva
                      ? <Btn variant="danger" small>Disattiva</Btn>
                      : <Btn variant="neutral" small>Riattiva</Btn>}
                  </div>
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div style={{ fontSize: 12, color: C.textLight }}>
        ⓘ Non è possibile disattivare una categoria se ci sono movimenti che la usano.
      </div>
    </div>
  );
}

// ── TAB 5: UTENTI ─────────────────────────────────────────────────
function TabUtenti() {
  const utenti = [
    { id: 1, username: "admin", ruolo: "admin", creato: "12.09.2024", attivo: true },
    { id: 2, username: "marco.bianchi", ruolo: "magazziniere", creato: "12.09.2024", attivo: true },
    { id: 3, username: "luisa.rossi", ruolo: "magazziniere", creato: "03.01.2025", attivo: true },
    { id: 4, username: "vecchio.user", ruolo: "magazziniere", creato: "01.01.2023", attivo: false },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Btn>＋ Nuovo utente</Btn>
      </div>

      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: C.bg }}>
            <tr>
              <TH>Username</TH>
              <TH>Ruolo</TH>
              <TH>Creato il</TH>
              <TH>Stato</TH>
              <TH></TH>
            </tr>
          </thead>
          <tbody>
            {utenti.map(u => (
              <tr key={u.id}>
                <TD>
                  <span style={{ fontWeight: 600, fontFamily: "monospace", fontSize: 13 }}>{u.username}</span>
                </TD>
                <TD>
                  {u.ruolo === "admin"
                    ? badge("Admin", C.primary, "#E8EEF7")
                    : badge("Magazziniere", C.textMid, C.bg)}
                </TD>
                <TD style={{ color: C.textMid }}>{u.creato}</TD>
                <TD>{u.attivo ? badge("Attivo", C.green, C.greenLight) : badge("Disattivo", C.textLight, C.bg)}</TD>
                <TD>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn variant="ghost" small>Reset password</Btn>
                    {u.attivo
                      ? <Btn variant="danger" small>Disattiva</Btn>
                      : <Btn variant="neutral" small>Riattiva</Btn>}
                  </div>
                </TD>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div style={{ fontSize: 12, color: C.textLight }}>
        La creazione e modifica utenti è riservata all'admin. Nessuna registrazione pubblica.
      </div>
    </div>
  );
}

// ── APP ───────────────────────────────────────────────────────────
const TABS = [
  { label: "Articoli", Component: TabArticoli },
  { label: "Marche & Categorie", Component: TabMarcheCategorie },
  { label: "Gruppi Taglie", Component: TabGruppiTaglie },
  { label: "Categorie Soci", Component: TabCategorieSoci },
  { label: "Utenti", Component: TabUtenti },
];

export default function Catalogo() {
  const [tab, setTab] = useState(0);
  const { Component } = TABS[tab];

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'DM Sans', 'Segoe UI', sans-serif", color: C.text }}>
      {/* navbar simulata */}
      <div style={{ background: C.primary, color: "#fff", padding: "0 32px", display: "flex", alignItems: "center", height: 52, gap: 32 }}>
        <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: "0.02em" }}>⬡ VC Magazzino</span>
        {["Magazzino", "Movimento", "Storico", "Catalogo"].map((n, i) => (
          <span key={n} style={{ fontSize: 13, fontWeight: i === 3 ? 700 : 400, opacity: i === 3 ? 1 : 0.65, cursor: "pointer", borderBottom: i === 3 ? "2px solid #fff" : "none", paddingBottom: 2 }}>{n}</span>
        ))}
        <span style={{ marginLeft: "auto", fontSize: 13, opacity: 0.7 }}>admin ↗</span>
      </div>

      {/* page */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 32px" }}>
        {/* header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.primary }}>Catalogo</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: C.textMid }}>Gestione articoli, anagrafiche, taglie, categorie soci e utenti</p>
        </div>

        {/* tab bar */}
        <div style={{ display: "flex", gap: 4, background: C.border, borderRadius: 10, padding: 4, width: "fit-content", marginBottom: 24 }}>
          {TABS.map((t, i) => (
            <Pill key={t.label} active={tab === i} onClick={() => setTab(i)}>{t.label}</Pill>
          ))}
        </div>

        {/* tab content */}
        <Component />
      </div>
    </div>
  );
}
