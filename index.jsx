import { useState, useRef, useCallback } from "react";

const API_URL = "https://api.anthropic.com/v1/messages";

const COLORS = {
  bg: "#060d1a", bg2: "#080f1e", bg3: "#0d1526", bg4: "#111d35",
  border: "#1e2d50", border2: "#0e1e38",
  green: "#00FF88", orange: "#FF6B35", gold: "#FFD700", blue: "#00d4ff",
  text: "#e8edf8", text2: "#c0d0e8", muted: "#5a7ab0", muted2: "#3a5080", muted3: "#2a4060",
};

const LOADING_STEPS = [
  { icon: "🔍", text: "Identificando times e competição..." },
  { icon: "📊", text: "Extraindo estatísticas do print..." },
  { icon: "⚽", text: "Analisando mercado de gols..." },
  { icon: "🟨", text: "Calculando probabilidade de cartões..." },
  { icon: "🚩", text: "Avaliando escanteios e corners..." },
  { icon: "⚡", text: "Montando a Super Odd ideal..." },
];

const TIPS_DATA = [
  { icon: "📊", title: "Value Betting", desc: "Aposte apenas quando a odd oferecida é maior que a probabilidade real que você calcula." },
  { icon: "🎯", title: "Kelly Criterion", desc: "Aposte (odd × prob - 1) / (odd - 1) da banca. Nunca arrisque mais de 5% por aposta." },
  { icon: "⚽", title: "Mercados de Gols", desc: "Over 1.5 gols acontece em ~68% das partidas de ligas top. Ótimo equilíbrio risco/retorno." },
  { icon: "🟨", title: "Cartões", desc: "Mercados de cartões são influenciados pelo histórico dos árbitros e rivalidades." },
  { icon: "🚩", title: "Escanteios", desc: "Times ofensivos (City, Bayern) têm média de 6+ escanteios. Use Over 9.5 em confrontos atacantes." },
  { icon: "💰", title: "Gestão de Banca", desc: "Defina uma banca fixa e nunca ultrapasse 3-5% por aposta. Registre todas as apostas." },
];

function getOddColor(odd) {
  return odd >= 5 ? COLORS.orange : odd >= 2.5 ? COLORS.gold : COLORS.green;
}
function getConfColor(c) {
  return c >= 70 ? COLORS.green : c >= 45 ? COLORS.gold : COLORS.orange;
}

function ConfBar({ conf, color }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontSize: 11, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 1 }}>Confiança</span>
        <span style={{ fontSize: 12, fontWeight: 700, color }}>{conf}%</span>
      </div>
      <div style={{ width: "100%", height: 5, background: "#1a2035", borderRadius: 3, overflow: "hidden" }}>
        <div style={{
          height: "100%", width: conf + "%", borderRadius: 3,
          background: `linear-gradient(90deg,${color}88,${color})`,
          boxShadow: `0 0 6px ${color}55`,
          transition: "width 1.2s cubic-bezier(0.4,0,0.2,1)"
        }} />
      </div>
    </div>
  );
}

function SuperOddCard({ data }) {
  const so = data.superOdd;
  return (
    <div style={{
      background: "linear-gradient(135deg,#0a1520,#0f1e3a 60%,#0a1520)",
      border: `2px solid #00FF8840`, borderRadius: 18, padding: "22px 20px",
      marginBottom: 18, position: "relative", overflow: "hidden"
    }}>
      <div style={{
        position: "absolute", top: -60, right: -60, width: 180, height: 180,
        background: "radial-gradient(circle,#00FF8810 0%,transparent 70%)", pointerEvents: "none"
      }} />
      <div style={{ color: COLORS.green, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 2, marginBottom: 8 }}>
        ⚡ Super Odd Recomendada
      </div>
      <div style={{ fontFamily: "Space Grotesk, sans-serif", fontWeight: 800, fontSize: 52, color: "#fff", lineHeight: 1, marginBottom: 4 }}>
        {parseFloat(so.combined).toFixed(2)}<span style={{ fontSize: 26, color: COLORS.green }}>x</span>
      </div>
      <div style={{ color: COLORS.muted, fontSize: 13, marginBottom: 16 }}>Combinação de {so.selections.length} seleções</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 16 }}>
        {so.selections.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
            <div style={{
              width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
              background: "#00FF8818", border: "1px solid #00FF8850",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: COLORS.green, fontSize: 10, fontWeight: 700, marginTop: 1
            }}>{i + 1}</div>
            <div style={{ color: COLORS.text2, fontSize: 13, lineHeight: 1.4 }}>{s}</div>
          </div>
        ))}
      </div>
      <ConfBar conf={so.probability} color={COLORS.green} />
      <div style={{
        background: "#00FF8808", border: "1px solid #00FF8820",
        borderRadius: 10, padding: "10px 14px", color: "#7ab890", fontSize: 12, lineHeight: 1.5, marginTop: 12
      }}>💡 {so.tip}</div>
    </div>
  );
}

function MarketCard({ m }) {
  const oc = getOddColor(m.odd);
  const cc = getConfColor(m.confidence);
  return (
    <div style={{
      background: `linear-gradient(135deg,${COLORS.bg3},${COLORS.bg4})`,
      border: `1px solid ${COLORS.border}`, borderRadius: 14, padding: "16px 18px",
      display: "flex", flexDirection: "column", gap: 10
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 3, fontWeight: 600 }}>{m.category}</div>
          <div style={{ fontFamily: "Space Grotesk, sans-serif", fontSize: 14, fontWeight: 600, color: COLORS.text }}>{m.label}</div>
        </div>
        <div style={{
          display: "inline-flex", alignItems: "center", borderRadius: 8, padding: "5px 13px",
          background: `${oc}18`, border: `1.5px solid ${oc}`, color: oc,
          boxShadow: `0 0 12px ${oc}30`,
          fontFamily: "Space Grotesk, sans-serif", fontWeight: 700, fontSize: 20, flexShrink: 0
        }}>{parseFloat(m.odd).toFixed(2)}x</div>
      </div>
      <ConfBar conf={m.confidence} color={cc} />
      <div style={{ color: "#4a6080", fontSize: 12, lineHeight: 1.5 }}>{m.reasoning}</div>
      {m.stats && m.stats.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {m.stats.map((s, i) => (
            <span key={i} style={{
              background: "#0a1020", border: `1px solid ${COLORS.border2}`,
              borderRadius: 6, padding: "2px 9px", color: "#7090b0", fontSize: 11
            }}>{s}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function Results({ data }) {
  const sorted = (data.markets || []).sort((a, b) => b.confidence - a.confidence);
  return (
    <div style={{ animation: "fadeUp 0.4s ease" }}>
      <div style={{
        background: `linear-gradient(135deg,${COLORS.bg3},${COLORS.bg4})`,
        border: `1px solid ${COLORS.border}`, borderRadius: 18, padding: "18px 20px", marginBottom: 18
      }}>
        <div style={{ fontSize: 11, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 5 }}>{data.competition || "Competição"}</div>
        <div style={{ fontFamily: "Space Grotesk, sans-serif", fontWeight: 700, fontSize: 20, color: "#fff", marginBottom: 10 }}>{data.match || "Partida detectada"}</div>
        <div style={{ display: "flex", gap: 6 }}>
          <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: "#00FF8812", border: "1px solid #00FF8833", color: COLORS.green }}>{sorted.length} mercados</span>
          <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: "#FFD70012", border: "1px solid #FFD70033", color: COLORS.gold }}>IA Confiante</span>
        </div>
      </div>
      {data.superOdd && <SuperOddCard data={data} />}
      {sorted.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10, fontWeight: 600 }}>Todos os mercados</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {sorted.map((m, i) => <MarketCard key={i} m={m} />)}
          </div>
        </div>
      )}
      <div style={{
        marginTop: 24, padding: "10px 14px", background: COLORS.bg2,
        border: `1px solid ${COLORS.border2}`, borderRadius: 10,
        color: COLORS.muted3, fontSize: 11, textAlign: "center", lineHeight: 1.5
      }}>⚠️ Análise gerada por IA para fins informativos. Aposte com responsabilidade. Odds são estimativas.</div>
    </div>
  );
}

function LoadingState({ stepIdx }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "32px 20px", textAlign: "center" }}>
      <div style={{
        width: 56, height: 56, border: `4px solid ${COLORS.border}`,
        borderTopColor: COLORS.green, borderRadius: "50%",
        animation: "spin 0.8s linear infinite"
      }} />
      <div style={{ fontFamily: "Space Grotesk, sans-serif", fontWeight: 700, fontSize: 18, color: COLORS.text }}>Analisando com IA...</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: 280 }}>
        {LOADING_STEPS.map((s, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "8px 14px", borderRadius: 8,
            background: i === stepIdx ? "#00FF8808" : COLORS.bg3,
            border: `1px solid ${i === stepIdx ? "#00FF8830" : COLORS.border2}`,
            color: i < stepIdx ? COLORS.muted2 : i === stepIdx ? COLORS.green : COLORS.muted,
            fontSize: 13, transition: "all 0.3s"
          }}>
            <span style={{ fontSize: 16 }}>{s.icon}</span> {s.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function HistoryTab({ history, onClear }) {
  if (!history.length) return (
    <div style={{ textAlign: "center", padding: "48px 20px", color: COLORS.muted2 }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
      <div style={{ fontFamily: "Space Grotesk, sans-serif", fontSize: 18, fontWeight: 700, color: COLORS.text2, marginBottom: 8 }}>Nenhuma análise ainda</div>
      <div style={{ fontSize: 13 }}>Suas análises aparecerão aqui</div>
    </div>
  );
  return (
    <div>
      <div style={{ fontSize: 11, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10, fontWeight: 600 }}>📋 Histórico de análises</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {history.map((a, i) => (
          <div key={i} style={{
            background: COLORS.bg3, border: `1px solid ${COLORS.border}`, borderRadius: 14,
            padding: "14px 16px", display: "flex", gap: 12, alignItems: "center"
          }}>
            <div style={{ width: 50, height: 50, borderRadius: 8, overflow: "hidden", flexShrink: 0, background: COLORS.bg4 }}>
              {a.thumb && <img src={a.thumb} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: "Space Grotesk, sans-serif", fontWeight: 600, fontSize: 14, color: COLORS.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.match || "Partida"}</div>
              <div style={{ fontSize: 11, color: COLORS.muted2, marginTop: 2 }}>{a.competition || ""} · {new Date(a.timestamp).toLocaleDateString("pt-BR")}</div>
            </div>
            <div style={{ color: COLORS.green, fontFamily: "Space Grotesk, sans-serif", fontWeight: 800, fontSize: 18, flexShrink: 0 }}>{parseFloat(a.superOdd?.combined || 0).toFixed(2)}x</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        <button onClick={onClear} style={{
          background: "none", border: `1px solid ${COLORS.border}`, borderRadius: 8,
          padding: "8px 16px", color: COLORS.muted2, fontSize: 12, cursor: "pointer", width: "100%"
        }}>🗑️ Limpar histórico</button>
      </div>
    </div>
  );
}

function TipsTab() {
  return (
    <div>
      <div style={{ fontSize: 11, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10, fontWeight: 600 }}>⚡ Dicas de apostas</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {TIPS_DATA.map((t, i) => (
          <div key={i} style={{ background: COLORS.bg3, border: `1px solid ${COLORS.border}`, borderRadius: 14, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 20 }}>{t.icon}</span>
              <span style={{ fontFamily: "Space Grotesk, sans-serif", fontWeight: 600, fontSize: 14, color: COLORS.text }}>{t.title}</span>
            </div>
            <div style={{ fontSize: 13, color: COLORS.muted, lineHeight: 1.6 }}>{t.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OddsAI() {
  const [tab, setTab] = useState("analyze");
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [error, setError] = useState(null);
  const [results, setResults] = useState(null);
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem("oddsai_history") || "[]"); } catch { return []; }
  });
  const [toast, setToast] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef();

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const addFiles = useCallback((newFiles) => {
    const arr = Array.from(newFiles);
    arr.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFiles(prev => [...prev, { dataUrl: e.target.result, file, id: Date.now() + Math.random() }]);
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const removeFile = (id) => setFiles(prev => prev.filter(f => f.id !== id));

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  };

  const runAnalysis = async () => {
    if (!files.length) return;
    setLoading(true);
    setError(null);
    setResults(null);
    setStepIdx(0);

    const stepTimer = setInterval(() => {
      setStepIdx(prev => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
    }, 700);

    try {
      const imageContents = files.map(({ dataUrl, file }) => ({
        type: "image",
        source: { type: "base64", media_type: file.type || "image/jpeg", data: dataUrl.split(",")[1] }
      }));

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "anthropic-dangerous-direct-browser-calls": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: `Voce e especialista em analise de apostas esportivas de futebol. Analise prints/imagens de jogos e retorne APENAS JSON valido (sem markdown, sem texto extra) com esta estrutura exata: {"match":"Time A vs Time B","competition":"Nome da competicao","markets":[{"category":"Gols","label":"selecao especifica","odd":1.85,"confidence":72,"reasoning":"justificativa em 1-2 frases","stats":["stat1","stat2"]}],"superOdd":{"combined":8.45,"probability":28,"selections":["selecao 1","selecao 2","selecao 3"],"tip":"dica importante"}} Analise todos mercados: resultado 1X2, Over/Under 0.5 1.5 2.5 3.5 gols, ambas marcam, handicap, escanteios, cartoes, marcadores. Retorne SOMENTE o JSON sem nenhum texto antes ou depois.`,
          messages: [{
            role: "user",
            content: [
              ...imageContents,
              { type: "text", text: "Analise este print de futebol. Identifique times, competicao e gere odds para todos os mercados. Crie a melhor super odd combinada. Retorne SOMENTE o JSON." }
            ]
          }]
        })
      });

      clearInterval(stepTimer);
      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error?.message || "HTTP " + response.status);
      }

      const text = data.content.filter(b => b.type === "text").map(b => b.text).join("");
      const clean = text.replace(/```json|```/g, "").trim();
      let parsed;
      try {
        parsed = JSON.parse(clean);
      } catch {
        const match = clean.match(/\{[\s\S]*\}/);
        if (match) parsed = JSON.parse(match[0]);
        else throw new Error("JSON inválido na resposta da IA");
      }

      const entry = { ...parsed, timestamp: Date.now(), thumb: files[0].dataUrl };
      const newHistory = [entry, ...history].slice(0, 20);
      setHistory(newHistory);
      try { localStorage.setItem("oddsai_history", JSON.stringify(newHistory)); } catch {}

      setResults(parsed);
      showToast("✅ Análise concluída!");
    } catch (err) {
      clearInterval(stepTimer);
      const msg = String(err.message || err || "");
      if (msg.includes("401") || msg.includes("403")) setError("Erro de autenticação. Abra este app dentro do Claude.ai.");
      else if (msg.includes("429")) setError("Limite de requisições atingido. Aguarde alguns segundos e tente novamente.");
      else setError("Erro: " + msg.substring(0, 200));
    } finally {
      setLoading(false);
    }
  };

  const styles = `
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap');
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #060d1a; font-family: 'Inter', sans-serif; }
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: #080f1e; }
    ::-webkit-scrollbar-thumb { background: #1e2d50; border-radius: 2px; }
  `;

  return (
    <>
      <style>{styles}</style>
      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: COLORS.bg, color: COLORS.text, fontFamily: "Inter, sans-serif" }}>
        {/* Header */}
        <header style={{
          position: "sticky", top: 0, zIndex: 100,
          background: "rgba(6,13,26,0.92)", backdropFilter: "blur(12px)",
          borderBottom: `1px solid ${COLORS.border2}`, padding: "0 16px"
        }}>
          <div style={{ maxWidth: 600, margin: "0 auto", height: 58, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg,#00FF88,#00b860)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>⚽</div>
              <div>
                <div style={{ fontFamily: "Space Grotesk, sans-serif", fontWeight: 800, fontSize: 18, color: "#fff" }}>OddsAI</div>
                <div style={{ fontSize: 10, color: COLORS.muted2, letterSpacing: 1.5, textTransform: "uppercase", lineHeight: 1 }}>Análise com IA</div>
              </div>
            </div>
            <div style={{
              display: "flex", alignItems: "center", gap: 5,
              background: "#00FF8812", border: "1px solid #00FF8830",
              borderRadius: 20, padding: "4px 10px", color: COLORS.green, fontSize: 11, fontWeight: 600
            }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: COLORS.green, animation: "pulse 1.5s ease-in-out infinite" }} />
              AO VIVO
            </div>
          </div>
        </header>

        {/* Main */}
        <main style={{ flex: 1, maxWidth: 600, width: "100%", margin: "0 auto", padding: "20px 16px 100px" }}>

          {tab === "analyze" && (
            <>
              {!loading && !results && (
                <div style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 11, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10, fontWeight: 600 }}>📸 Enviar prints do jogo</div>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    style={{
                      border: `2px dashed ${dragOver ? COLORS.green : files.length ? "#00FF8840" : COLORS.border}`,
                      borderStyle: files.length ? "solid" : "dashed",
                      borderRadius: 18, padding: "28px 20px",
                      display: "flex", flexDirection: "column", alignItems: "center",
                      gap: 10, cursor: "pointer", background: dragOver ? "#00FF8808" : COLORS.bg2,
                      transition: "all 0.2s", textAlign: "center"
                    }}
                  >
                    <div style={{ fontSize: 36 }}>📲</div>
                    <div style={{ fontFamily: "Space Grotesk, sans-serif", fontWeight: 600, fontSize: 15, color: COLORS.text }}>Toque para enviar print</div>
                    <div style={{ fontSize: 12, color: COLORS.muted2 }}>Escalação · Stats · Odds ao vivo · H2H</div>
                    <input ref={fileInputRef} type="file" accept="image/*" multiple style={{ display: "none" }}
                      onChange={e => addFiles(e.target.files)} />
                  </div>

                  {files.length > 0 && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                      {files.map(f => (
                        <div key={f.id} style={{ width: 64, height: 64, borderRadius: 10, overflow: "hidden", border: `2px solid ${COLORS.border}`, position: "relative" }}>
                          <img src={f.dataUrl} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
                          <button onClick={() => removeFile(f.id)} style={{
                            position: "absolute", top: 2, right: 2, width: 18, height: 18, borderRadius: "50%",
                            background: "rgba(0,0,0,0.7)", border: "none", color: "#fff", fontSize: 10,
                            cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center"
                          }}>×</button>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={runAnalysis}
                    disabled={!files.length}
                    style={{
                      width: "100%", padding: 15, borderRadius: 14, border: "none",
                      cursor: files.length ? "pointer" : "not-allowed", marginTop: 14,
                      fontFamily: "Space Grotesk, sans-serif", fontWeight: 700, fontSize: 16,
                      background: files.length ? "linear-gradient(90deg,#00FF88,#00cc70)" : COLORS.bg3,
                      color: files.length ? "#060d1a" : COLORS.muted3,
                      boxShadow: files.length ? "0 4px 24px #00FF8840" : "none",
                      transition: "all 0.25s"
                    }}
                  >⚡ Gerar Análise Completa</button>
                </div>
              )}

              {loading && <LoadingState stepIdx={stepIdx} />}

              {error && (
                <div style={{
                  background: "#FF6B3510", border: "1px solid #FF6B3530",
                  borderRadius: 14, padding: "14px 16px", color: COLORS.orange,
                  fontSize: 13, lineHeight: 1.5, marginBottom: 20
                }}>⚠️ {error}</div>
              )}

              {results && !loading && (
                <>
                  <button onClick={() => { setResults(null); setFiles([]); setError(null); }} style={{
                    background: "none", border: `1px solid ${COLORS.border}`, borderRadius: 8,
                    padding: "8px 16px", color: COLORS.muted2, fontSize: 12, cursor: "pointer", marginBottom: 16
                  }}>← Nova análise</button>
                  <Results data={results} />
                </>
              )}

              {!loading && !results && !files.length && (
                <div>
                  <div style={{ fontSize: 11, color: COLORS.muted, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10, fontWeight: 600 }}>💡 O que enviar para melhor análise</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    {[
                      { icon: "📊", title: "Estatísticas", desc: "Dados de ataque, defesa e posse de bola" },
                      { icon: "👥", title: "Escalações", desc: "Times titulares e desfalques" },
                      { icon: "📈", title: "Odds ao vivo", desc: "Cotações das casas de apostas" },
                      { icon: "🤝", title: "H2H", desc: "Histórico de confrontos diretos" },
                    ].map((t, i) => (
                      <div key={i} style={{ background: COLORS.bg2, border: `1px solid ${COLORS.border2}`, borderRadius: 14, padding: 14 }}>
                        <div style={{ fontSize: 22, marginBottom: 7 }}>{t.icon}</div>
                        <div style={{ fontFamily: "Space Grotesk, sans-serif", fontWeight: 600, fontSize: 13, color: COLORS.text2, marginBottom: 4 }}>{t.title}</div>
                        <div style={{ fontSize: 11, color: COLORS.muted2, lineHeight: 1.4 }}>{t.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "history" && (
            <HistoryTab history={history} onClear={() => {
              if (confirm("Limpar histórico?")) {
                setHistory([]);
                try { localStorage.removeItem("oddsai_history"); } catch {}
              }
            }} />
          )}

          {tab === "tips" && <TipsTab />}
        </main>

        {/* Bottom Nav */}
        <nav style={{
          position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 100,
          background: "rgba(8,15,30,0.95)", backdropFilter: "blur(12px)",
          borderTop: `1px solid ${COLORS.border2}`,
          display: "flex", justifyContent: "space-around", alignItems: "center",
          padding: "8px 0 8px"
        }}>
          {[
            { id: "analyze", icon: "🔍", label: "ANALISAR" },
            { id: "history", icon: "📋", label: "HISTÓRICO" },
            { id: "tips", icon: "⚡", label: "DICAS" },
          ].map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} style={{
              display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
              padding: "6px 16px", borderRadius: 10, cursor: "pointer",
              border: "none", background: "none"
            }}>
              <span style={{ fontSize: 20 }}>{n.icon}</span>
              <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.5, color: tab === n.id ? COLORS.green : COLORS.muted2 }}>{n.label}</span>
            </button>
          ))}
        </nav>

        {/* Toast */}
        {toast && (
          <div style={{
            position: "fixed", bottom: 80, left: "50%", transform: "translateX(-50%)",
            background: COLORS.bg3, border: `1px solid ${COLORS.border}`,
            borderRadius: 100, padding: "10px 20px",
            color: COLORS.text2, fontSize: 13, fontWeight: 500,
            whiteSpace: "nowrap", zIndex: 200, boxShadow: "0 8px 32px rgba(0,0,0,0.4)"
          }}>{toast}</div>
        )}
      </div>
    </>
  );
}
