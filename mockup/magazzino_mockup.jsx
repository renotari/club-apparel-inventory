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

const articoli = [
  { id: 1, nome: "Maglia Estiva Uomo", marca: "Assos", taglie: [
    { t: "XS", q: 0 }, { t: "S", q: 1 }, { t: "M", q: 5 }, { t: "L", q: 3 }, { t: "XL", q: 2 }, { t: "XXL", q: 0 }
  ]},
  { id: 2, nome: "Maglia Estiva Donna", marca: "Assos", taglie: [
    { t: "XS", q: 2 }, { t: "S", q: 0 }, { t: "M", q: 4 }, { t: "L", q: 1 }, { t: "XL", q: 0 }
  ]},
  { id: 3, nome: "Pantaloncini Summer Uomo", marca: "Assos", taglie: [
    { t: "XS", q: 0 }, { t: "S", q: 3 }, { t: "M", q: 3 }, { t: "L", q: 1 }, { t: "XL", q: 0 }, { t: "XXL", q: 2 }
  ]},
  { id: 4, nome: "Pantaloncini Summer Donna", marca: "Assos", taglie: [
    { t: "XS", q: 1 }, { t: "S", q: 2 }, { t: "M", q: 0 }, { t: "L", q: 0 }
  ]},
  { id: 5, nome: "Calze Assos", marca: "Assos", taglie: [
    { t: "36-38", q: 8 }, { t: "39-41", q: 5 }, { t: "42-44", q: 2 }, { t: "45-46", q: 0 }
  ]},
  { id: 6, nome: "Giacca Primavera Unisex", marca: "Assos", taglie: [
    { t: "S", q: 2 }, { t: "M", q: 1 }, { t: "L", q: 0 }, { t: "XL", q: 3 }, { t: "XXL", q: 1 }
  ]},
  { id: 7, nome: "Guanti Estivi Assos", marca: "Assos", taglie: [
    { t: "XS", q: 0 }, { t: "S", q: 4 }, { t: "M", q: 2 }, { t: "L", q: 1 }, { t: "XL", q: 0 }
  ]},
  { id: 8, nome: "Guanti Invernali Assos", marca: "Assos", taglie: [
    { t: "XS", q: 1 }, { t: "S", q: 2 }, { t: "M", q: 0 }, { t: "L", q: 1 }, { t: "XL", q: 2 }
  ]},
];

function semaforoColor(q) {
  if (q === 0) return { bg: C.redLight, color: C.red };
  if (q <= 2) return { bg: C.yellowLight, color: C.yellow };
  return { bg: C.greenLight, color: C.green };
}

const totale = 3240;

export default function Magazzino() {
  const [search, setSearch] = useState("");
  const [annoExport, setAnnoExport] = useState("2026");
  const [showAnnoMenu, setShowAnnoMenu] = useState(false);
  const anni = ["2026", "2025", "2024"];
  const filtered = articoli.filter(a =>
    a.nome.toLowerCase().includes(search.toLowerCase()) ||
    a.marca.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", minHeight: "100vh", background: "#D0D5DD", padding: "24px 16px", fontFamily: "'DM Sans','Segoe UI',sans-serif" }}>
      <div style={{ width: 375, background: C.bg, borderRadius: 36, overflow: "hidden", boxShadow: "0 24px 80px rgba(0,0,0,0.25)", minHeight: 700, display: "flex", flexDirection: "column" }}>

        {/* status bar */}
        <div style={{ background: C.primary, padding: "12px 20px 8px", display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>9:41</span>
          <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 11 }}>●●●</span>
        </div>

        {/* navbar */}
        <div style={{ background: C.primary, padding: "8px 20px 14px", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "#fff", fontWeight: 800, fontSize: 16 }}>Magazzino</span>
          <div style={{ marginLeft: "auto", position: "relative" }}>
            <span style={{ fontSize: 20 }}>🔔</span>
            <span style={{ position: "absolute", top: -4, right: -4, background: C.red, color: "#fff", borderRadius: 99, fontSize: 9, fontWeight: 800, padding: "1px 4px" }}>2</span>
          </div>
        </div>

        {/* totale + ricerca */}
        <div style={{ padding: "12px 16px 10px", background: C.surface, borderBottom: `1.5px solid ${C.border}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 12, color: C.textLight, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>Valore magazzino</span>
            <span style={{ fontSize: 20, fontWeight: 800, color: C.primary }}>{totale.toLocaleString()} CHF</span>
          </div>
          <input
            placeholder="Cerca articolo o marca…"
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ width: "100%", border: `1.5px solid ${C.border}`, borderRadius: 8, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", outline: "none", boxSizing: "border-box", background: C.bg }}
          />
        </div>

        {/* lista articoli */}
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px 90px" }}>
          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "40px 0", color: C.textLight, fontSize: 14 }}>Nessun articolo trovato</div>
          )}
          {filtered.map(a => (
            <div key={a.id} style={{
              background: C.surface, borderRadius: 12,
              border: `1.5px solid ${C.border}`,
              marginBottom: 10, overflow: "hidden",
            }}>
              {/* intestazione articolo */}
              <div style={{ padding: "10px 14px 8px", borderBottom: `1px solid ${C.border}` }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: C.text }}>{a.nome}</span>
                <span style={{ fontSize: 11, color: C.textLight, marginLeft: 8 }}>{a.marca}</span>
              </div>

              {/* griglia taglie — wrap */}
              <div style={{ padding: "10px 12px 12px", display: "flex", flexWrap: "wrap", gap: 8 }}>
                {a.taglie.map(({ t, q }) => {
                  const { bg, color } = semaforoColor(q);
                  return (
                    <div key={t} style={{
                      display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
                      background: bg, borderRadius: 8, padding: "7px 12px", minWidth: 52,
                    }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color, letterSpacing: "0.02em" }}>{t}</span>
                      <span style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1 }}>{q}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* bottom bar */}
        <div style={{
          position: "sticky", bottom: 0,
          background: C.surface, borderTop: `1.5px solid ${C.border}`,
          padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <div style={{ position: "relative" }}>
            <div style={{ display: "flex", borderRadius: 8, overflow: "hidden", border: `1.5px solid ${C.accent}` }}>
              <button style={{
                border: "none", padding: "9px 14px",
                background: "transparent", color: C.accent,
                fontFamily: "inherit", fontWeight: 700, fontSize: 13, cursor: "pointer",
              }}>📥 Esporta {annoExport}</button>
              <button onClick={() => setShowAnnoMenu(v => !v)} style={{
                border: "none", borderLeft: `1.5px solid ${C.accent}`,
                padding: "9px 10px", background: "transparent",
                color: C.accent, cursor: "pointer", fontSize: 12,
              }}>▾</button>
            </div>
            {showAnnoMenu && (
              <div style={{
                position: "absolute", bottom: "110%", left: 0,
                background: C.surface, border: `1.5px solid ${C.border}`,
                borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                zIndex: 10, minWidth: 120, overflow: "hidden",
              }}>
                {anni.map(a => (
                  <div key={a} onClick={() => { setAnnoExport(a); setShowAnnoMenu(false); }} style={{
                    padding: "10px 16px", fontSize: 13, cursor: "pointer",
                    fontWeight: a === annoExport ? 700 : 400,
                    color: a === annoExport ? C.accent : C.text,
                    background: a === annoExport ? C.accentLight : "transparent",
                  }}>{a}</div>
                ))}
              </div>
            )}
          </div>
          <button style={{
            border: "none", borderRadius: 8, padding: "9px 20px",
            background: C.accent, color: "#fff", fontFamily: "inherit", fontWeight: 800, fontSize: 14, cursor: "pointer",
          }}>＋ Movimento</button>
        </div>

      </div>
    </div>
  );
}
