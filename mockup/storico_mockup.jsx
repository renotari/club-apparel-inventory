import { useState } from "react";

const C = {
  bg: "#F2F4F7",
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

const movimenti = [
  {
    id: 101, tipo: "uscita", data: "03.03.2026", socio: "Rima Joel", categoria: "U13", note: "",
    righe: [
      { articolo: "Maglia Estiva Uomo", taglia: "XS" },
      { articolo: "Pantaloncini Summer Uomo", taglia: "XS" },
      { articolo: "Calze Assos", taglia: "36-38" },
    ]
  },
  {
    id: 102, tipo: "uscita", data: "03.03.2026", socio: "Barudoni Reto", categoria: "U17", note: "",
    righe: [
      { articolo: "Maglia Estiva Uomo", taglia: "M" },
      { articolo: "Pantaloncini Summer Uomo", taglia: "M" },
    ]
  },
  {
    id: 100, tipo: "entrata", data: "01.03.2026", socio: null, categoria: null, note: "Rifornimento primavera",
    righe: [
      { articolo: "Maglia Estiva Uomo", taglia: "S", qta: 5 },
      { articolo: "Maglia Estiva Uomo", taglia: "M", qta: 5 },
      { articolo: "Maglia Estiva Donna", taglia: "S", qta: 3 },
      { articolo: "Calze Assos", taglia: "39-41", qta: 10 },
    ]
  },
  {
    id: 99, tipo: "uscita", data: "16.01.2026", socio: "Veri Ailim", categoria: "U19", note: "",
    righe: [
      { articolo: "Maglia Estiva Uomo", taglia: "S" },
    ]
  },
  {
    id: 98, tipo: "uscita", data: "16.01.2026", socio: "Surer Tim", categoria: "U17", note: "",
    righe: [
      { articolo: "Maglia Estiva Uomo", taglia: "S" },
      { articolo: "Pantaloncini Summer Uomo", taglia: "S" },
      { articolo: "Calze Assos", taglia: "39-41" },
    ]
  },
  {
    id: 97, tipo: "uscita", data: "16.01.2026", socio: "Grieco Edoardo", categoria: "U15", note: "",
    righe: [
      { articolo: "Maglia Estiva Uomo", taglia: "XS" },
    ]
  },
];

function MovimentoCard({ m, onDelete, onEdit }) {
  const [expanded, setExpanded] = useState(true);
  const isUscita = m.tipo === "uscita";
  const accent = isUscita ? C.accent : C.green;
  const accentLight = isUscita ? C.accentLight : C.greenLight;
  const label = isUscita ? "Uscita" : "Entrata";

  return (
    <div style={{ background: C.surface, borderRadius: 14, border: `1.5px solid ${C.border}`, overflow: "hidden", marginBottom: 10 }}>
      {/* testata card */}
      <div
        onClick={() => setExpanded(e => !e)}
        style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", background: expanded ? C.surface : C.bg }}
      >
        {/* tipo badge */}
        <span style={{
          fontSize: 11, fontWeight: 800, letterSpacing: "0.05em", textTransform: "uppercase",
          padding: "3px 9px", borderRadius: 99, background: accentLight, color: accent, whiteSpace: "nowrap",
        }}>{label}</span>

        {/* info principale */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {isUscita ? m.socio : (m.note || "Entrata")}
          </div>
          <div style={{ fontSize: 12, color: C.textLight, marginTop: 1 }}>
            {m.data}{m.categoria ? ` · ${m.categoria}` : ""} · {m.righe.length} {m.righe.length === 1 ? "articolo" : "articoli"}
          </div>
        </div>

        {/* chevron */}
        <span style={{ color: C.textLight, fontSize: 16, transition: "transform .2s", transform: expanded ? "rotate(180deg)" : "rotate(0deg)" }}>⌄</span>
      </div>

      {/* righe */}
      {expanded && (
        <>
          <div style={{ borderTop: `1px solid ${C.border}` }}>
            {m.righe.map((r, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "9px 14px 9px 20px",
                borderBottom: i < m.righe.length - 1 ? `1px solid ${C.border}` : "none",
                background: i % 2 === 0 ? C.surface : C.bg,
              }}>
                <span style={{ fontSize: 13, color: C.textMid, flex: 1 }}>
                  {r.qta && r.qta > 1 ? <span style={{ fontWeight: 700, color: C.text, marginRight: 6 }}>{r.qta}×</span> : null}
                  {r.articolo}
                </span>
                <span style={{
                  fontSize: 13, fontWeight: 800, color: accent,
                  background: accentLight, padding: "3px 10px", borderRadius: 7, marginLeft: 8,
                }}>{r.taglia}</span>
              </div>
            ))}
          </div>

          {/* azioni */}
          <div style={{ borderTop: `1px solid ${C.border}`, padding: "8px 14px", display: "flex", gap: 8, justifyContent: "flex-end", background: C.bg }}>
            <button onClick={() => onEdit(m)} style={{
              border: `1.5px solid ${C.accent}`, borderRadius: 8, padding: "5px 14px",
              background: "transparent", color: C.accent, fontFamily: "inherit", fontWeight: 600, fontSize: 12, cursor: "pointer",
            }}>Modifica</button>
            <button onClick={() => onDelete(m)} style={{
              border: `1.5px solid ${C.red}`, borderRadius: 8, padding: "5px 14px",
              background: "transparent", color: C.red, fontFamily: "inherit", fontWeight: 600, fontSize: 12, cursor: "pointer",
            }}>Elimina</button>
          </div>
        </>
      )}
    </div>
  );
}

export default function StoricoMobile() {
  const [filtroTipo, setFiltroTipo] = useState("tutti");
  const [filtroAperto, setFiltroAperto] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);

  const filtered = movimenti.filter(m =>
    filtroTipo === "tutti" || m.tipo === filtroTipo
  );

  // raggruppa per data
  const perData = filtered.reduce((acc, m) => {
    if (!acc[m.data]) acc[m.data] = [];
    acc[m.data].push(m);
    return acc;
  }, {});

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", minHeight: "100vh", background: "#D0D5DD", padding: "24px 16px", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <div style={{ width: 375, background: C.bg, borderRadius: 36, overflow: "hidden", boxShadow: "0 24px 80px rgba(0,0,0,0.25)", minHeight: 700, display: "flex", flexDirection: "column" }}>

        {/* status bar */}
        <div style={{ background: C.primary, padding: "12px 20px 8px", display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>9:41</span>
          <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 11 }}>●●●</span>
        </div>

        {/* navbar */}
        <div style={{ background: C.primary, padding: "8px 20px 16px", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 20, cursor: "pointer" }}>←</span>
          <span style={{ color: "#fff", fontWeight: 800, fontSize: 16 }}>Storico Movimenti</span>
          <div style={{ marginLeft: "auto", display: "flex", gap: 12, alignItems: "center" }}>
            <button onClick={() => setFiltroAperto(f => !f)} style={{
              background: filtroAperto ? "rgba(255,255,255,0.2)" : "transparent",
              border: "1.5px solid rgba(255,255,255,0.4)", borderRadius: 8,
              color: "#fff", fontFamily: "inherit", fontSize: 12, fontWeight: 700,
              padding: "5px 10px", cursor: "pointer",
            }}>Filtri {filtroTipo !== "tutti" ? "●" : ""}</button>
            <div style={{ position: "relative" }}>
              <span style={{ fontSize: 20 }}>🔔</span>
              <span style={{ position: "absolute", top: -4, right: -4, background: C.red, color: "#fff", borderRadius: 99, fontSize: 9, fontWeight: 800, padding: "1px 4px" }}>2</span>
            </div>
          </div>
        </div>

        {/* filtri panel */}
        {filtroAperto && (
          <div style={{ background: C.surface, borderBottom: `1.5px solid ${C.border}`, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.textLight, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Tipo</div>
              <div style={{ display: "flex", gap: 8 }}>
                {[["tutti","Tutti"],["uscita","Uscite"],["entrata","Entrate"]].map(([val, label]) => (
                  <button key={val} onClick={() => setFiltroTipo(val)} style={{
                    flex: 1, padding: "8px 0", border: `1.5px solid ${filtroTipo === val ? C.accent : C.border}`,
                    borderRadius: 8, background: filtroTipo === val ? C.accentLight : C.bg,
                    color: filtroTipo === val ? C.accent : C.textMid,
                    fontFamily: "inherit", fontWeight: 700, fontSize: 13, cursor: "pointer",
                  }}>{label}</button>
                ))}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.textLight, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Periodo</div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="date" defaultValue="2026-01-01" style={{ flex: 1, border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "7px 10px", fontSize: 13, fontFamily: "inherit", outline: "none", color: C.text }} />
                <span style={{ color: C.textLight, fontSize: 13 }}>→</span>
                <input type="date" defaultValue="2026-03-03" style={{ flex: 1, border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "7px 10px", fontSize: 13, fontFamily: "inherit", outline: "none", color: C.text }} />
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.textLight, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Socio</div>
              <input placeholder="Cognome e nome…" style={{ width: "100%", border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 13, fontFamily: "inherit", outline: "none", color: C.text, background: C.surface, boxSizing: "border-box" }} />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.textLight, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Articolo</div>
              <select style={{ width: "100%", border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 13, fontFamily: "inherit", outline: "none", color: C.text, background: C.surface }}>
                <option>Tutti gli articoli</option>
                <option>Maglia Estiva Uomo</option>
                <option>Pantaloncini Summer Uomo</option>
                <option>Calze Assos</option>
              </select>
            </div>
          </div>
        )}

        {/* lista */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 80px" }}>
          {Object.entries(perData).map(([data, items]) => (
            <div key={data}>
              {/* separatore data */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, marginTop: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: C.textLight, letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{data}</span>
                <div style={{ flex: 1, height: 1, background: C.border }} />
              </div>
              {items.map(m => (
                <MovimentoCard key={m.id} m={m} onDelete={setDeleteTarget} onEdit={setEditTarget} />
              ))}
            </div>
          ))}
        </div>

        {/* dialog elimina */}
        {deleteTarget && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", borderRadius: 36, overflow: "hidden" }}>
            <div style={{ width: "100%", background: C.surface, borderRadius: "20px 20px 0 0", padding: "24px 20px 32px" }}>
              <div style={{ fontWeight: 800, fontSize: 16, color: C.text, marginBottom: 8 }}>Elimina movimento</div>
              <div style={{ fontSize: 14, color: C.textMid, marginBottom: 20 }}>
                Vuoi eliminare l'uscita di <strong>{deleteTarget.socio || "entrata"}</strong> del {deleteTarget.data}? L'operazione è irreversibile.
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setDeleteTarget(null)} style={{
                  flex: 1, padding: "13px 0", border: `1.5px solid ${C.border}`, borderRadius: 12,
                  background: C.bg, color: C.textMid, fontFamily: "inherit", fontWeight: 700, fontSize: 15, cursor: "pointer",
                }}>Annulla</button>
                <button onClick={() => setDeleteTarget(null)} style={{
                  flex: 1, padding: "13px 0", border: "none", borderRadius: 12,
                  background: C.red, color: "#fff", fontFamily: "inherit", fontWeight: 800, fontSize: 15, cursor: "pointer",
                }}>Elimina</button>
              </div>
            </div>
          </div>
        )}

        {/* dialog modifica campi testuali */}
        {editTarget && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", borderRadius: 36, overflow: "hidden" }}>
            <div style={{ width: "100%", background: C.surface, borderRadius: "20px 20px 0 0", padding: "24px 20px 32px" }}>
              <div style={{ fontWeight: 800, fontSize: 16, color: C.text, marginBottom: 4 }}>Modifica movimento</div>
              <div style={{ fontSize: 12, color: C.textLight, marginBottom: 16 }}>Solo campi testuali modificabili — articoli e quantità sono immutabili.</div>
              {editTarget.tipo === "uscita" && (
                <>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.textMid, marginBottom: 6 }}>Socio</div>
                  <input defaultValue={editTarget.socio} style={{ width: "100%", border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "9px 12px", fontSize: 14, fontFamily: "inherit", outline: "none", marginBottom: 12, boxSizing: "border-box" }} />
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.textMid, marginBottom: 6 }}>Categoria</div>
                  <select defaultValue={editTarget.categoria} style={{ width: "100%", border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "9px 12px", fontSize: 14, fontFamily: "inherit", outline: "none", marginBottom: 12 }}>
                    <option>U13</option><option>U15</option><option>U17</option><option>U19</option><option>Adulti</option>
                  </select>
                </>
              )}
              <div style={{ fontSize: 13, fontWeight: 600, color: C.textMid, marginBottom: 6 }}>Note</div>
              <input defaultValue={editTarget.note} placeholder="Opzionale" style={{ width: "100%", border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "9px 12px", fontSize: 14, fontFamily: "inherit", outline: "none", marginBottom: 20, boxSizing: "border-box" }} />
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setEditTarget(null)} style={{
                  flex: 1, padding: "13px 0", border: `1.5px solid ${C.border}`, borderRadius: 12,
                  background: C.bg, color: C.textMid, fontFamily: "inherit", fontWeight: 700, fontSize: 15, cursor: "pointer",
                }}>Annulla</button>
                <button onClick={() => setEditTarget(null)} style={{
                  flex: 1, padding: "13px 0", border: "none", borderRadius: 12,
                  background: C.accent, color: "#fff", fontFamily: "inherit", fontWeight: 800, fontSize: 15, cursor: "pointer",
                }}>Salva</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
