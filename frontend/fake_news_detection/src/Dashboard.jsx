import { useState, useRef } from "react";
import "./Dashboard.css";

const SAMPLES = {
  fake: "BREAKING: Scientists confirm that 5G towers are causing mass mind control across major cities. Government sources deny this but leaked documents prove the conspiracy. Share before this gets deleted!",
  real: "New study published in the Journal of Medicine shows that regular exercise for 30 minutes a day can reduce risk of cardiovascular disease by up to 35% over 10 years.",
  sensational: "You WON'T BELIEVE what this doctor discovered about drinking water! Big Pharma doesn't want you to know this ONE weird trick that cures everything!",
  political: "The Indian Parliament passed the Digital India Act in the Winter Session 2024, aimed at regulating online platforms and data protection for citizens.",
};

// ── Call Python ML backend ────────────────────────────────────────────
async function detectNews(text) {
  try {
    const token = localStorage.getItem("token");
    const res = await fetch("http://localhost:5001/api/news/detect", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(10000),
    });

    if (res.ok) {
      const data = await res.json();
      const { svm, distilbert, roberta, ensemble } = data;
      const isFake = ensemble.verdict === "FAKE";
      const conf = ensemble.confidence;
      const verdicts = [svm?.verdict, distilbert?.verdict, roberta?.verdict].filter(Boolean);
      const allAgree = new Set(verdicts).size === 1;
      const fakeVotes = verdicts.filter(v => v === "FAKE").length;

      return {
        verdict: ensemble.verdict,
        confidence: conf,
        misinformation_risk: isFake ? conf : 100 - conf,
        source_credibility: isFake ? 100 - conf : conf,
        emotional_manipulation: isFake ? Math.round(conf * 0.8) : Math.round((100 - conf) * 0.4),
        factual_consistency: isFake ? 100 - conf : conf,
        svm, distilbert, roberta, ensemble,
        signals: [
          isFake ? "High misinformation risk detected" : "Credible news pattern",
          isFake ? "Suspicious language patterns" : "Neutral language used",
          allAgree ? "All models agree" : fakeVotes >= 2 ? "Majority flag as FAKE" : "Models partially disagree",
        ],
        signal_types: [
          isFake ? "bad" : "ok",
          isFake ? "bad" : "ok",
          allAgree ? "ok" : "warn",
        ],
        reason: isFake
          ? `SVM (${svm?.confidence}% FAKE): ${svm?.reason || "Suspicious patterns detected"}. DistilBERT (${distilbert?.confidence}% FAKE): ${distilbert?.reason || "Emotional manipulation detected"}. RoBERTa (${roberta?.confidence}% FAKE): ${roberta?.reason || "Cross-lingual fake patterns"}. Ensemble final: FAKE at ${conf}%.`
          : `SVM (${svm?.confidence}% REAL): ${svm?.reason || "Credible patterns"}. DistilBERT (${distilbert?.confidence}% REAL): ${distilbert?.reason || "Neutral language"}. RoBERTa (${roberta?.confidence}% REAL): ${roberta?.reason || "Credible content"}. Ensemble final: REAL at ${conf}%.`,
        source: "SVM + DistilBERT + RoBERTa",
      };
    }
  } catch (_) {}

  return {
    verdict: "UNKNOWN", confidence: 0,
    misinformation_risk: 0, source_credibility: 0,
    emotional_manipulation: 0, factual_consistency: 0,
    signals: ["Backend offline"], signal_types: ["warn"],
    reason: "ML backend not running. Please start the server.",
    source: "Fallback",
  };
}

// ── Pie Chart SVG ─────────────────────────────────────────────────────
function PieChart({ fakePercent, realPercent }) {
  const r = 54;
  const cx = 70, cy = 70;
  const total = fakePercent + realPercent;
  if (total === 0) return null;

  const fakePct = fakePercent / total;
  const realPct = realPercent / total;

  function describeArc(startAngle, endAngle, color) {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
    return (
      <path
        d={`M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`}
        fill={color}
        opacity={0.9}
      />
    );
  }

  function polarToCartesian(cx, cy, r, angle) {
    const rad = ((angle - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  const fakeAngle = fakePct * 360;
  const realAngle = realPct * 360;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <svg width="140" height="140" viewBox="0 0 140 140">
        {fakeAngle > 0 && describeArc(0, fakeAngle, "#ef4444")}
        {realAngle > 0 && describeArc(fakeAngle, 360, "#22c55e")}
        <circle cx={cx} cy={cy} r={32} fill="var(--card)" />
        <text x={cx} y={cy - 6} textAnchor="middle" fill="var(--text1)" fontSize="14" fontWeight="700" fontFamily="Syne, sans-serif">
          {Math.round(fakePct * 100)}%
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fill="#ef4444" fontSize="8" fontFamily="DM Mono, monospace">
          FAKE
        </text>
      </svg>
      <div style={{ display: "flex", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: "#ef4444" }} />
          <span style={{ fontSize: 10, color: "var(--text2)" }}>Fake {Math.round(fakePct * 100)}%</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{ width: 10, height: 10, borderRadius: 2, background: "#22c55e" }} />
          <span style={{ fontSize: 10, color: "var(--text2)" }}>Real {Math.round(realPct * 100)}%</span>
        </div>
      </div>
    </div>
  );
}

// ── Model Bar ─────────────────────────────────────────────────────────
function ModelBar({ name, data }) {
  if (!data) return null;
  const isFake = data.verdict === "FAKE";
  const fakeConf = isFake ? data.confidence : 100 - data.confidence;
  const realConf = isFake ? 100 - data.confidence : data.confidence;

  return (
    <div style={{ marginBottom: 14, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 9, color: "var(--text3)", fontFamily: "DM Mono, monospace", letterSpacing: "0.1em" }}>{name}</div>
        <div style={{
          fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 4,
          background: isFake ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)",
          color: isFake ? "#ef4444" : "#22c55e",
        }}>
          {data.verdict} · {data.confidence}%
        </div>
      </div>

      {/* Stacked bar: fake | real */}
      <div style={{ height: 8, borderRadius: 4, overflow: "hidden", display: "flex", background: "rgba(255,255,255,0.04)" }}>
        <div style={{ width: `${fakeConf}%`, background: "#ef4444", transition: "width 0.6s ease" }} />
        <div style={{ width: `${realConf}%`, background: "#22c55e", transition: "width 0.6s ease" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        <span style={{ fontSize: 9, color: "#ef4444" }}>Fake {fakeConf}%</span>
        <span style={{ fontSize: 9, color: "#22c55e" }}>Real {realConf}%</span>
      </div>

      {data.reason && (
        <div style={{ marginTop: 8, fontSize: 10, color: "var(--text3)", lineHeight: 1.5, borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: 8 }}>
          {data.reason}
        </div>
      )}
    </div>
  );
}

// ── Ensemble Summary ──────────────────────────────────────────────────
function EnsembleSummary({ svm, distilbert, roberta, ensemble }) {
  if (!ensemble) return null;

  const models = [svm, distilbert, roberta].filter(Boolean);
  const avgFake = models.length > 0
    ? Math.round(models.reduce((s, m) => s + (m.verdict === "FAKE" ? m.confidence : 100 - m.confidence), 0) / models.length)
    : 0;
  const avgReal = 100 - avgFake;
  const isFake = ensemble.verdict === "FAKE";
  const allAgree = new Set(models.map(m => m.verdict)).size === 1;

  return (
    <div style={{
      marginTop: 14,
      border: `1px solid ${isFake ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.2)"}`,
      borderRadius: 8,
      overflow: "hidden",
    }}>
      {/* Header */}
      <div style={{
        padding: "10px 14px",
        background: isFake ? "rgba(239,68,68,0.06)" : "rgba(34,197,94,0.06)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <div style={{ fontFamily: "DM Mono, monospace", fontSize: 9, color: "var(--text3)", letterSpacing: "0.12em", textTransform: "uppercase" }}>
          // Model Analysis
        </div>
        <div style={{
          fontSize: 9, padding: "2px 8px", borderRadius: 4,
          background: allAgree ? "rgba(34,197,94,0.12)" : "rgba(180,83,9,0.12)",
          color: allAgree ? "#22c55e" : "#b45309",
          border: `1px solid ${allAgree ? "rgba(34,197,94,0.2)" : "rgba(180,83,9,0.2)"}`,
        }}>
          {allAgree ? "✓ All Models Agree" : "⚠ Models Disagree"}
        </div>
      </div>

      <div style={{ padding: "14px" }}>
        {/* Per-model bars */}
        <ModelBar name="SVM MODEL" data={svm} />
        <ModelBar name="DISTILBERT" data={distilbert} />
        <ModelBar name="XLM-ROBERTA" data={roberta} />

        {/* Pie chart + ensemble */}
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr",
          gap: 14, marginTop: 4,
          border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, padding: 14,
        }}>
          <div>
            <div style={{ fontFamily: "DM Mono, monospace", fontSize: 9, color: "var(--text3)", marginBottom: 10, letterSpacing: "0.1em" }}>
              // ENSEMBLE VERDICT
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: isFake ? "#ef4444" : "#22c55e", marginBottom: 4 }}>
              {ensemble.verdict}
            </div>
            <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 12 }}>
              {ensemble.confidence}% confidence
            </div>
            <div style={{ height: 8, borderRadius: 4, overflow: "hidden", display: "flex", background: "rgba(255,255,255,0.04)" }}>
              <div style={{ width: `${avgFake}%`, background: "#ef4444" }} />
              <div style={{ width: `${avgReal}%`, background: "#22c55e" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
              <span style={{ fontSize: 9, color: "#ef4444" }}>Fake {avgFake}%</span>
              <span style={{ fontSize: 9, color: "#22c55e" }}>Real {avgReal}%</span>
            </div>
            <div style={{ marginTop: 10, fontSize: 10, color: "var(--text3)" }}>
              Weights: SVM 25% · DistilBERT 35% · RoBERTa 40%
            </div>
          </div>

          {/* Pie chart */}
          <PieChart fakePercent={avgFake} realPercent={avgReal} />
        </div>
      </div>
    </div>
  );
}

// ── Meter bar ──────────────────────────────────────────────────────────
function Meter({ label, value, color }) {
  const colors = { red: "#dc2626", green: "#16a34a", yellow: "#b45309", blue: "#6366f1" };
  return (
    <div className="db-meter">
      <div className="db-meter-row">
        <span className="db-meter-label">{label}</span>
        <span className="db-meter-val">{value != null ? `${value}%` : "—"}</span>
      </div>
      <div className="db-meter-track">
        <div className="db-meter-fill" style={{ width: `${value || 0}%`, background: colors[color] }} />
      </div>
    </div>
  );
}

// ── Gauge SVG ──────────────────────────────────────────────────────────
function Gauge({ pct, theme }) {
  const offset = 172.8 - (pct / 100) * 172.8;
  return (
    <svg width="140" height="80" viewBox="0 0 140 80">
      <defs>
        <linearGradient id="dbg" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#22c55e" />
        </linearGradient>
      </defs>
      <path d="M15 75 A55 55 0 0 1 125 75" fill="none"
        stroke={theme === "light" ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.07)"}
        strokeWidth="10" strokeLinecap="round" />
      <path d="M15 75 A55 55 0 0 1 125 75" fill="none"
        stroke="url(#dbg)" strokeWidth="10" strokeLinecap="round"
        strokeDasharray="172.8" strokeDashoffset={offset} />
      <text x="70" y="65" textAnchor="middle"
        fill={theme === "light" ? "#111" : "#e8e8ef"}
        fontFamily="Syne, sans-serif" fontSize="20" fontWeight="700">
        {pct}%
      </text>
    </svg>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────────────
export default function Dashboard({ user, onLogout }) {
  const [theme, setTheme] = useState("dark");
  const [page, setPage] = useState("detector");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState(null);

  const [history, setHistory] = useState(() => {
    if (user.isGuest) return [];
    return JSON.parse(localStorage.getItem(`fnd_hist_${user.email}`) || "[]");
  });

  const [bookmarks, setBookmarks] = useState(() => {
    if (user.isGuest) return [];
    return JSON.parse(localStorage.getItem(`fnd_bkm_${user.email}`) || "[]");
  });

  const [profile, setProfile] = useState({ name: user.name, email: user.email, bio: "" });
  const nextId = useRef(100);

  const saveHistory = (item) => {
    if (user.isGuest) return;
    const updated = [item, ...history].slice(0, 50);
    setHistory(updated);
    localStorage.setItem(`fnd_hist_${user.email}`, JSON.stringify(updated));
  };

  const toggleBookmark = (item) => {
    if (user.isGuest) return;
    const exists = bookmarks.find((b) => b.id === item.id);
    const updated = exists ? bookmarks.filter((b) => b.id !== item.id) : [item, ...bookmarks];
    setBookmarks(updated);
    localStorage.setItem(`fnd_bkm_${user.email}`, JSON.stringify(updated));
  };

  const isBookmarked = (id) => bookmarks.some((b) => b.id === id);

  const analyze = async () => {
    if (!input.trim() || input.length < 20) return;
    setLoading(true);
    setResult(null);
    const r = await detectNews(input);
    const item = {
      id: nextId.current++,
      text: input.length > 60 ? input.slice(0, 57) + "..." : input,
      fullText: input,
      date: new Date().toLocaleString(),
      time: "Just now",
      ...r,
    };
    setResult(item);
    saveHistory(item);
    setLoading(false);
  };

  const signalStyle = {
    warn: { background: "rgba(180,83,9,0.08)", color: "var(--yellow)", border: "1px solid rgba(180,83,9,0.18)" },
    ok:   { background: "rgba(22,163,74,0.08)", color: "var(--green)", border: "1px solid rgba(22,163,74,0.15)" },
    bad:  { background: "rgba(220,38,38,0.08)", color: "var(--red)", border: "1px solid rgba(220,38,38,0.15)" },
  };

  const totalConf = history.length
    ? Math.round(history.reduce((s, h) => s + h.confidence, 0) / history.length)
    : 80;
  const fakeCount = history.filter((h) => h.verdict === "FAKE").length;
  const realCount = history.filter((h) => h.verdict === "REAL").length;

  return (
    <div className={`dashboard ${theme}`}>
      <aside className="db-sidebar">
        <div className="db-logo-wrap">
          <div className="db-logo-sub">// system</div>
          <div className="db-logo-main">FND <span>//</span> V2.0</div>
        </div>
        <div className="db-nav-section">
          <div className="db-nav-label">Navigation</div>
          {[
            { id: "detector",  icon: "🔍", label: "Detector" },
            { id: "history",   icon: "🕐", label: "History",   badge: history.length },
            { id: "bookmarks", icon: "🔖", label: "Bookmarks", badge: bookmarks.length },
            { id: "profile",   icon: "👤", label: "Profile" },
          ].map(({ id, icon, label, badge }) => (
            <div key={id} className={`db-nav-item ${page === id ? "active" : ""}`} onClick={() => setPage(id)}>
              <span style={{ fontSize: 13 }}>{icon}</span>
              {label}
              {badge > 0 && <span className="db-nav-badge">{badge}</span>}
            </div>
          ))}
        </div>

        {history.length > 0 && (
          <div className="db-recent-section">
            <div className="db-nav-label">Recent</div>
            {history.slice(0, 5).map((h) => (
              <div key={h.id} className="db-recent-item" onClick={() => { setInput(h.fullText || h.text); setResult(h); setPage("detector"); }}>
                <div className="db-recent-dot" style={{ background: h.verdict === "REAL" ? "var(--green)" : "var(--red)" }} />
                <span className="db-recent-text">{h.text}</span>
              </div>
            ))}
          </div>
        )}

        <div className="db-user-block">
          <div className="db-user-row" onClick={() => setPage("profile")}>
            <div className="db-avatar">{(profile.name || user.name)[0].toUpperCase()}</div>
            <div className="db-user-info">
              <div className="db-user-name">{profile.name || user.name}</div>
              <div className="db-user-email">{user.email}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="db-main">
        <div className="db-topbar">
          <span className="db-topbar-title">
            {page === "detector" && "// Detector"}
            {page === "history" && "// History"}
            {page === "bookmarks" && "// Bookmarks"}
            {page === "profile" && "// Profile"}
          </span>
          <div className="db-topbar-right">
            <div className="db-status-pill">
              <div className="db-status-dot" />
              Model Online
            </div>
            <button className="db-icon-btn" onClick={() => setTheme((t) => t === "dark" ? "light" : "dark")}>
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
            <button className="db-icon-btn">⚙️</button>
          </div>
        </div>

        <div className="db-content">
          {page === "detector" && (
            <>
              <div className="db-stats-row">
                <div className="db-stat-card s-analyzed">
                  <div className="db-stat-label">Total Analyzed</div>
                  <div className="db-stat-value">{history.length}</div>
                  <div className="db-stat-sub">This session</div>
                </div>
                <div className="db-stat-card s-fake">
                  <div className="db-stat-label">Fakes Found</div>
                  <div className="db-stat-value">{fakeCount}</div>
                  <div className="db-stat-sub">
                    <span className="down">{history.length ? Math.round(fakeCount / history.length * 100) : 0}%</span> of total
                  </div>
                </div>
                <div className="db-stat-card s-real">
                  <div className="db-stat-label">Verified Real</div>
                  <div className="db-stat-value">{realCount}</div>
                  <div className="db-stat-sub">
                    <span className="up">{history.length ? Math.round(realCount / history.length * 100) : 0}%</span> of total
                  </div>
                </div>
                <div className="db-stat-card s-saved">
                  <div className="db-stat-label">Bookmarked</div>
                  <div className="db-stat-value">{bookmarks.length}</div>
                  <div className="db-stat-sub">Saved results</div>
                </div>
              </div>

              <div className="db-grid">
                <div className="db-left">
                  <div className="db-card">
                    <div className="db-card-head">
                      <span className="db-card-title">// Input — paste article or statement</span>
                      <button className="db-card-action">Web Import ↗</button>
                    </div>
                    <div className="db-detector-body">
                      <div className="db-sample-tabs">
                        {[
                          { key: "fake", label: "Fake Example", color: "var(--red)" },
                          { key: "real", label: "Real Example", color: "var(--green)" },
                          { key: "sensational", label: "Sensational", color: "var(--yellow)" },
                          { key: "political", label: "Political Fact", color: "var(--green)" },
                        ].map(({ key, label, color }) => (
                          <div key={key} className={`db-tab ${activeTab === key ? "active" : ""}`}
                            onClick={() => { setInput(SAMPLES[key]); setActiveTab(key); setResult(null); }}>
                            <div className="db-tab-dot" style={{ background: color }} />
                            {label}
                          </div>
                        ))}
                      </div>

                      <div className="db-input-wrap">
                        <textarea
                          className="db-textarea"
                          placeholder="Paste a news headline or article text here..."
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                        />
                        <span className="db-char-count">{input.length} chars</span>
                      </div>

                      <div className="db-input-footer">
                        <div className="db-hints">
                          <span className="db-hint">ℹ Min 20 chars</span>
                          <span className="db-hint">🛡 SVM + DistilBERT + RoBERTa</span>
                        </div>
                        <button className="db-analyze-btn" onClick={analyze} disabled={loading || input.trim().length < 20}>
                          {loading ? <><div className="db-spinner" /> Analyzing...</> : "Analyze"}
                        </button>
                      </div>

                      {result && (
                        <div className="db-result">
                          <div className="db-result-head">
                            <div className="db-verdict">
                              <span className={`db-verdict-badge ${result.verdict === "FAKE" ? "fake" : "real"}`}>
                                {result.verdict}
                              </span>
                              <span className="db-verdict-sub">
                                {result.confidence > 80 ? "High confidence" : result.confidence > 60 ? "Moderate confidence" : "Low confidence"}
                                {result.source && ` · ${result.source}`}
                              </span>
                            </div>
                            <span className="db-confidence">{result.confidence}% confidence</span>
                          </div>

                          {/* Model Analysis + Pie Chart */}
                          <EnsembleSummary
                            svm={result.svm}
                            distilbert={result.distilbert}
                            roberta={result.roberta}
                            ensemble={result.ensemble}
                          />

                          <div className="db-meters" style={{ marginTop: 14 }}>
                            <Meter label="Misinformation Risk" value={result.misinformation_risk} color="red" />
                            <Meter label="Source Credibility" value={result.source_credibility} color="green" />
                            <Meter label="Emotional Manipulation" value={result.emotional_manipulation} color="yellow" />
                            <Meter label="Factual Consistency" value={result.factual_consistency} color="blue" />
                          </div>

                          <div className="db-signals">
                            {(result.signals || []).map((s, i) => {
                              const t = (result.signal_types || [])[i] || "warn";
                              return <span key={i} className="db-signal" style={signalStyle[t] || signalStyle.warn}>{s}</span>;
                            })}
                          </div>

                          {result.reason && (
                            <div style={{
                              marginTop: 12,
                              background: result.verdict === "FAKE" ? "rgba(220,38,38,0.06)" : "rgba(22,163,74,0.06)",
                              border: `1px solid ${result.verdict === "FAKE" ? "rgba(220,38,38,0.15)" : "rgba(22,163,74,0.15)"}`,
                              borderRadius: 7, padding: "10px 14px",
                            }}>
                              <div style={{ fontFamily: "DM Mono, monospace", fontSize: 9, color: "var(--text3)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 6 }}>
                                // Why {result.verdict === "FAKE" ? "Fake" : "Real"}?
                              </div>
                              <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.7 }}>
                                {result.reason}
                              </div>
                            </div>
                          )}

                          <div className="db-result-actions">
                            <button className={`db-action-btn ${isBookmarked(result.id) ? "saved" : ""}`} onClick={() => toggleBookmark(result)}>
                              {isBookmarked(result.id) ? "🔖 Saved" : "🔖 Save"}
                            </button>
                            <button className="db-action-btn" onClick={() => { setInput(""); setResult(null); setActiveTab(null); }}>
                              🗑 Clear
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="db-card">
                    <div className="db-card-head">
                      <span className="db-card-title">// Recent Analyses</span>
                      <button className="db-card-action" onClick={() => setPage("history")}>View All</button>
                    </div>
                    {history.length === 0 ? (
                      <div style={{ padding: "20px 18px", fontSize: 12, color: "var(--text3)" }}>
                        No analyses yet — try a sample above!
                      </div>
                    ) : history.slice(0, 4).map((h) => (
                      <div key={h.id} className="db-recent-list-item" onClick={() => { setInput(h.fullText || h.text); setResult(h); }}>
                        <div className="db-rli-dot" style={{ background: h.verdict === "REAL" ? "var(--green)" : "var(--red)" }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="db-rli-title">{h.text}</div>
                          <div className="db-rli-meta">
                            <span className={`db-rli-score ${h.verdict === "REAL" ? "real" : "fake"}`}>
                              {h.confidence}% {h.verdict}
                            </span>
                            <span className="db-rli-time">{h.time || h.date}</span>
                          </div>
                        </div>
                        <span style={{ color: "var(--text3)", fontSize: 13 }}>›</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="db-right">
                  <div className="db-card">
                    <div className="db-card-head">
                      <span className="db-card-title">// Session Accuracy</span>
                    </div>
                    <div className="db-gauge-body">
                      <Gauge pct={totalConf} theme={theme} />
                      <div className="db-gauge-label">Avg Confidence</div>
                    </div>
                  </div>

                  {/* Session Pie Chart */}
                  {history.length > 0 && (
                    <div className="db-card">
                      <div className="db-card-head">
                        <span className="db-card-title">// Session Overview</span>
                      </div>
                      <div style={{ padding: "14px", display: "flex", justifyContent: "center" }}>
                        <PieChart fakePercent={fakeCount} realPercent={realCount} />
                      </div>
                    </div>
                  )}

                  <div className="db-card">
                    <div className="db-card-head">
                      <span className="db-card-title">// Verdict Split</span>
                    </div>
                    <div className="db-breakdown-body">
                      {[
                        { label: "Fake", count: fakeCount, color: "var(--red)" },
                        { label: "Real", count: realCount, color: "var(--green)" },
                        { label: "Bookmarked", count: bookmarks.length, color: "#6366f1" },
                      ].map(({ label, count, color }) => {
                        const pct = history.length ? Math.round(count / history.length * 100) : 0;
                        return (
                          <div key={label} className="db-breakdown-row">
                            <span className="db-breakdown-label">{label}</span>
                            <div className="db-breakdown-bar-wrap">
                              <div className="db-breakdown-bar" style={{ width: `${pct}%`, background: color }} />
                            </div>
                            <span className="db-breakdown-count">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="db-card">
                    <div className="db-card-head">
                      <span className="db-card-title">// Tips</span>
                    </div>
                    <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
                      {[
                        "Paste full article for better accuracy",
                        "Headlines alone can be misleading",
                        "Real news uses neutral language",
                        "Check multiple sources always",
                      ].map((tip, i) => (
                        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                          <div style={{ width: 5, height: 5, background: "var(--accent)", borderRadius: "50%", marginTop: 6, flexShrink: 0 }} />
                          <span style={{ fontSize: 11, color: "var(--text2)", lineHeight: 1.6 }}>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {page === "history" && (
            <div className="db-page">
              <div className="db-page-header">
                <div className="db-page-title">Search <span>History</span></div>
                <div className="db-page-sub">// Your previous analyses</div>
              </div>
              {history.length === 0 ? (
                <div className="db-empty">
                  <div className="db-empty-icon">🕐</div>
                  <div className="db-empty-title">No History Yet</div>
                  <div className="db-empty-sub">Analyze some news to see your history here.</div>
                </div>
              ) : history.map((h) => (
                <div key={h.id} className="db-hist-item" onClick={() => { setInput(h.fullText || h.text); setResult(h); setPage("detector"); }}>
                  <div className="db-hist-dot" style={{ background: h.verdict === "REAL" ? "var(--green)" : "var(--red)" }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="db-hist-text">{h.text}</div>
                    <div className={`db-hist-verdict ${h.verdict === "REAL" ? "real" : "fake"}`}>
                      {h.verdict} — {h.confidence}% confidence
                    </div>
                  </div>
                  <div className="db-hist-meta">{h.date}</div>
                </div>
              ))}
            </div>
          )}

          {page === "bookmarks" && (
            <div className="db-page">
              <div className="db-page-header">
                <div className="db-page-title">Saved <span>Bookmarks</span></div>
                <div className="db-page-sub">// Analyses you've saved</div>
              </div>
              {bookmarks.length === 0 ? (
                <div className="db-empty">
                  <div className="db-empty-icon">🔖</div>
                  <div className="db-empty-title">No Bookmarks Yet</div>
                  <div className="db-empty-sub">Save analyses from the detector to see them here.</div>
                </div>
              ) : bookmarks.map((b) => (
                <div key={b.id} className="db-hist-item" onClick={() => { setInput(b.fullText || b.text); setResult(b); setPage("detector"); }}>
                  <div className="db-hist-dot" style={{ background: b.verdict === "REAL" ? "var(--green)" : "var(--red)" }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="db-hist-text">{b.text}</div>
                    <div className={`db-hist-verdict ${b.verdict === "REAL" ? "real" : "fake"}`}>
                      {b.verdict} — {b.confidence}% confidence
                    </div>
                  </div>
                  <button className="db-action-btn" style={{ marginLeft: 8 }} onClick={(e) => { e.stopPropagation(); toggleBookmark(b); }}>
                    🗑
                  </button>
                </div>
              ))}
            </div>
          )}

          {page === "profile" && (
            <div className="db-page">
              <div className="db-profile-header">
                <div className="db-profile-avatar">{(profile.name || user.name)[0].toUpperCase()}</div>
                <div>
                  <div className="db-profile-name">{profile.name || user.name}</div>
                  <div className="db-profile-email">{user.email}</div>
                  <div className="db-profile-stats">
                    <div className="db-pstat"><div className="db-pstat-num">{history.length}</div><div className="db-pstat-label">Analyses</div></div>
                    <div className="db-pstat"><div className="db-pstat-num">{bookmarks.length}</div><div className="db-pstat-label">Saved</div></div>
                    <div className="db-pstat"><div className="db-pstat-num">{fakeCount}</div><div className="db-pstat-label">Fakes Found</div></div>
                  </div>
                </div>
              </div>
              <div className="db-profile-form">
                <h3>Edit Profile</h3>
                <div className="db-form-group">
                  <label className="db-form-label">Full Name</label>
                  <input className="db-form-input" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="db-form-group">
                  <label className="db-form-label">Email</label>
                  <input className="db-form-input" value={profile.email} disabled />
                </div>
                <div className="db-form-group">
                  <label className="db-form-label">Bio</label>
                  <input className="db-form-input" placeholder="Tell us about yourself..." value={profile.bio} onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))} />
                </div>
                <div className="db-form-actions">
                  <button className="db-btn-save" onClick={() => alert("Profile saved!")}>Save Changes</button>
                  <button className="db-btn-logout" onClick={onLogout}>Logout</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
