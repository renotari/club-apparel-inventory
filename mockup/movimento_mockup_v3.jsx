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
  text: "#1C2535",
  textMid: "#5A6478",
  textLight: "#9BA3B2",
};

// Lista piatta, ordine configurato dall'admin nel Catalogo
const articoli = [
  { id: 1, nome: "Maglia Estiva Uomo", taglie: ["XS","S","M","L","XL","XXL"] },
  { id: 2, nome: "Maglia Estiva Donna", taglie: ["XS","S","M","L","XL"] },
  { id: 3, nome: "Pantaloncini Summer Uomo", taglie: ["XS","S","M","L","XL","XXL"] },
  { id: 4, nome: "Pantaloncini Summer Donna", taglie: ["XS","S","M","L","XL"] },
  { id: 5, nome: "Calze Assos", taglie: ["36-38","39-41","42-44","45-46"] },
  { id: 6, nome: "Giacca Primavera Unisex", taglie: ["S","M","L","XL","XXL"] },
  { id: 7, nome: "Giacca Inverno Unisex", taglie: ["S","M","L","XL","XXL"] },
  { id: 8, nome: "Guanti Estivi Assos", taglie: ["XS","S","M","L","XL"] },
  { id: 9, nome: "Guanti Invernali Assos", taglie: ["XS","S","M","L","XL"] },
  { id: 10, nome: "Calzamaglia Invernale Uomo", taglie: ["S","M","L","XL","XXL"] },
  { id: 11, nome: "Vest Antivento", taglie: ["S","M","L","XL","XXL"] },
  { id: 12, nome: "T-Shirt VC3VB", taglie: ["S","M","L","XL","XXL"] },
];

const categorieSocio = ["U7","U9","U11","U13","U15","U17","U19","Adulti","Soci sostenitori","Altro"];

export default function MovimentoMobile() {
  const [tipo, setTipo] = useState("uscita");
  const [socio, setSocio] = useState("");
  const [categoria, setCategoria] = useState("");
  const [data, setData] = useState("2026-03-03");
  const [note, setNote] = useState("");
  const [taglie, setTaglie] = useState({});
  const [step, setStep] = useState("form");

  const righeSelezionate = articoli.filter(a => taglie[a.id]);
  const canConfirm = tipo === "entrata"
    ? righeSelezionate.length > 0
    : righeSelezionate.length > 0 && socio.trim() !== "";

  const reset = () => { setTaglie({}); setSocio(""); setCategoria(""); setNote(""); setStep("form"); };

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
          <span style={{ color: "#fff", fontWeight: 800, fontSize: 16 }}>Registra Movimento</span>
          <div style={{ marginLeft: "auto", position: "relative" }}>
            <span style={{ fontSize: 20 }}>🔔</span>
            <span style={{ position: "absolute", top: -4, right: -4, background: C.red, color: "#fff", borderRadius: 99, fontSize: 9, fontWeight: 800, padding: "1px 4px" }}>2</span>
          </div>
        </div>

        {step === "form" ? (
          <div style={{ flex: 1, overflowY: "auto", paddingBottom: 100 }}>

            {/* tipo toggle */}
            <div style={{ margin: "16px 16px 0", background: C.border, borderRadius: 12, padding: 4, display: "flex", gap: 4 }}>
              {["uscita","entrata"].map(t => (
                <button key={t} onClick={() => setTipo(t)} style={{
                  flex: 1, padding: "10px 0", border: "none", borderRadius: 9, cursor: "pointer",
                  fontFamily: "inherit", fontWeight: 700, fontSize: 14, transition: "all .15s",
                  background: tipo === t ? (t === "uscita" ? C.primary : C.green) : "transparent",
                  color: tipo === t ? "#fff" : C.textMid,
                }}>
                  {t === "uscita" ? "📤 Uscita" : "📥 Entrata"}
                </button>
              ))}
            </div>

            {/* testata */}
            <div style={{ margin: "12px 16px 0", background: C.surface, borderRadius: 12, overflow: "hidden", border: `1.5px solid ${C.border}` }}>

              {/* data */}
              <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, color: C.textMid, fontWeight: 600 }}>Data</span>
                <input type="date" value={data} onChange={e => setData(e.target.value)}
                  style={{ border: "none", fontSize: 13, fontWeight: 700, color: C.text, background: "transparent", fontFamily: "inherit", outline: "none", textAlign: "right" }} />
              </div>

              {/* socio — solo uscite, OBBLIGATORIO */}
              {tipo === "uscita" && (<>
                <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ fontSize: 13, color: C.textMid, fontWeight: 600, marginBottom: 6 }}>
                    Socio <span style={{ color: C.red }}>*</span>
                  </div>
                  <input
                    placeholder="Cognome e nome"
                    value={socio} onChange={e => setSocio(e.target.value)}
                    style={{ width: "100%", border: "none", fontSize: 14, color: C.text, background: "transparent", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}
                  />
                </div>

                {/* categoria socio — OPZIONALE */}
                <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ fontSize: 13, color: C.textMid, fontWeight: 600, marginBottom: 6 }}>
                    Categoria <span style={{ color: C.textLight, fontWeight: 400, fontSize: 12 }}>(opzionale)</span>
                  </div>
                  <select value={categoria} onChange={e => setCategoria(e.target.value)}
                    style={{ width: "100%", border: "none", fontSize: 14, color: categoria ? C.text : C.textLight, background: "transparent", fontFamily: "inherit", outline: "none", appearance: "none" }}>
                    <option value="">— seleziona —</option>
                    {categorieSocio.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </>)}

              {/* note */}
              <div style={{ padding: "12px 16px" }}>
                <div style={{ fontSize: 13, color: C.textMid, fontWeight: 600, marginBottom: 6 }}>
                  Note <span style={{ color: C.textLight, fontWeight: 400, fontSize: 12 }}>(opzionale)</span>
                </div>
                <input
                  placeholder="…"
                  value={note} onChange={e => setNote(e.target.value)}
                  style={{ width: "100%", border: "none", fontSize: 14, color: C.text, background: "transparent", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}
                />
              </div>
            </div>

            {/* lista articoli piatta, ordine da Catalogo */}
            <div style={{ margin: "16px 16px 0" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.textLight, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 10 }}>
                Articoli — seleziona le taglie
              </div>

              <div style={{ background: C.surface, borderRadius: 12, overflow: "hidden", border: `1.5px solid ${C.border}` }}>
                {articoli.map((a, i) => {
                  const selected = taglie[a.id];
                  return (
                    <div key={a.id} style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "13px 16px",
                      borderBottom: i < articoli.length - 1 ? `1px solid ${C.border}` : "none",
                      background: selected ? C.accentLight : C.surface,
                      transition: "background .12s",
                    }}>
                      <span style={{
                        fontSize: 14, fontWeight: selected ? 700 : 500,
                        color: selected ? C.accent : C.text,
                        flex: 1, paddingRight: 12,
                      }}>
                        {a.nome}
                      </span>
                      <select
                        value={selected || ""}
                        onChange={e => {
                          const val = e.target.value;
                          setTaglie(prev => {
                            const next = { ...prev };
                            if (val) next[a.id] = val; else delete next[a.id];
                            return next;
                          });
                        }}
                        style={{
                          border: `1.5px solid ${selected ? C.accent : C.border}`,
                          borderRadius: 8, padding: "7px 10px", fontSize: 14, fontWeight: 700,
                          color: selected ? C.accent : C.textLight,
                          background: selected ? C.accentLight : C.bg,
                          fontFamily: "inherit", outline: "none", minWidth: 90,
                        }}>
                        <option value="">— —</option>
                        {a.taglie.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* riepilogo selezionati */}
            {righeSelezionate.length > 0 && (
              <div style={{ margin: "12px 16px 0", background: C.accentLight, borderRadius: 12, padding: "12px 16px", border: `1.5px solid ${C.accent}` }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.accent, marginBottom: 8 }}>
                  {righeSelezionate.length} {righeSelezionate.length === 1 ? "articolo selezionato" : "articoli selezionati"}
                </div>
                {righeSelezionate.map(a => (
                  <div key={a.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                    <span style={{ color: C.text }}>{a.nome}</span>
                    <span style={{ fontWeight: 700, color: C.accent }}>{taglie[a.id]}</span>
                  </div>
                ))}
              </div>
            )}

          </div>
        ) : (
          /* step conferma */
          <div style={{ flex: 1, overflowY: "auto", padding: "16px", paddingBottom: 100 }}>
            <div style={{ background: C.surface, borderRadius: 12, border: `1.5px solid ${C.border}`, overflow: "hidden", marginBottom: 16 }}>
              <div style={{ padding: "14px 16px", borderBottom: `1px solid ${C.border}`, background: C.bg }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: C.textMid, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {tipo === "uscita" ? "📤 Uscita" : "📥 Entrata"} — Conferma
                </span>
              </div>
              {tipo === "uscita" && (
                <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, color: C.textMid }}>Socio</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{socio}</span>
                </div>
              )}
              {tipo === "uscita" && categoria && (
                <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, color: C.textMid }}>Categoria</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>{categoria}</span>
                </div>
              )}
              <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", borderBottom: note ? `1px solid ${C.border}` : "none" }}>
                <span style={{ fontSize: 13, color: C.textMid }}>Data</span>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{data}</span>
              </div>
              {note && (
                <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, color: C.textMid }}>Note</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.textMid }}>{note}</span>
                </div>
              )}
            </div>

            <div style={{ background: C.surface, borderRadius: 12, border: `1.5px solid ${C.border}`, overflow: "hidden" }}>
              <div style={{ padding: "14px 16px", borderBottom: `1px solid ${C.border}`, background: C.bg }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: C.textMid }}>Articoli</span>
              </div>
              {righeSelezionate.map((a, i) => (
                <div key={a.id} style={{
                  padding: "13px 16px",
                  borderBottom: i < righeSelezionate.length - 1 ? `1px solid ${C.border}` : "none",
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                }}>
                  <span style={{ fontSize: 14, color: C.text }}>{a.nome}</span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: C.accent, background: C.accentLight, padding: "4px 12px", borderRadius: 8 }}>{taglie[a.id]}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* bottom bar */}
        <div style={{
          position: "sticky", bottom: 0, background: C.surface,
          borderTop: `1.5px solid ${C.border}`, padding: "12px 16px",
          display: "flex", gap: 10,
        }}>
          {step === "form" ? (
            <>
              <button onClick={reset} style={{
                flex: 1, padding: "14px 0", border: `1.5px solid ${C.border}`, borderRadius: 12,
                background: C.bg, color: C.textMid, fontFamily: "inherit", fontWeight: 700, fontSize: 15, cursor: "pointer",
              }}>Annulla</button>
              <button
                onClick={() => canConfirm && setStep("confirm")}
                style={{
                  flex: 2, padding: "14px 0", border: "none", borderRadius: 12,
                  background: canConfirm ? C.accent : C.border,
                  color: canConfirm ? "#fff" : C.textLight,
                  fontFamily: "inherit", fontWeight: 800, fontSize: 15,
                  cursor: canConfirm ? "pointer" : "not-allowed",
                  transition: "all .15s",
                }}>
                {righeSelezionate.length > 0 ? `Rivedi (${righeSelezionate.length})` : "Registra"}
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setStep("form")} style={{
                flex: 1, padding: "14px 0", border: `1.5px solid ${C.border}`, borderRadius: 12,
                background: C.bg, color: C.textMid, fontFamily: "inherit", fontWeight: 700, fontSize: 15, cursor: "pointer",
              }}>← Modifica</button>
              <button onClick={reset} style={{
                flex: 2, padding: "14px 0", border: "none", borderRadius: 12,
                background: C.green, color: "#fff",
                fontFamily: "inherit", fontWeight: 800, fontSize: 15, cursor: "pointer",
              }}>✓ Conferma</button>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
