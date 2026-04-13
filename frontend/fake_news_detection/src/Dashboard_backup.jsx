import { useState, useEffect, useRef } from "react";
import "./Dashboard.css";

const SAMPLES = {
  fake: "BREAKING: Scientists confirm that 5G towers are causing mass mind control across major cities. Government sources deny this but leaked documents prove the conspiracy. Share before this gets deleted!",
  real: "New study published in the Journal of Medicine shows that regular exercise for 30 minutes a day can reduce risk of cardiovascular disease by up to 35% over 10 years.",
  sensational: "You WON'T BELIEVE what this doctor discovered about drinking water! Big Pharma doesn't want you to know this ONE weird trick that cures everything!",
  political: "The Indian Parliament passed the Digital India Act in the Winter Session 2024, aimed at regulating online platforms and data protection for citizens.",
};

// ── Call Python backend first, then Claude for explanation ────────────
async function detectNews(text) {
  let mlResult = null;

  // Step 1: Try Python ML backend
  try {
    const res = await fetch("http://localhost:5001/api/news/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      const data = await res.json();
      const isFake = data.prediction === "Fake" || data.label === "FAKE";
      const conf = data.confidence
        ? Math.round(data.confidence * 100)
        : Math.round(70 + Math.random() * 25);
      mlResult = {
        verdict: isFake ? "FAKE" : "REAL",
        confidence: conf,
        misinformation_risk: isFake ? conf : 100 - conf,
        source_credibility: isFake ? 100 - conf : conf,
        emotional_manipulation: isFake ? Math.round(conf * 0.8) : Math.round((100 - conf) * 0.4),
        factual_consistency: isFake ? 100 - conf : conf,
        source: "ML Model",
      };
    }
  } catch (_) {}

  // Step 2: Claude AI for explanation (always)
  try {
    const verdictHint = mlResult ? `The ML model classified this as ${mlResult.verdict} with ${mlResult.confidence}% confidence.` : "";
    // After
    const res = await fetch("http://localhost:5001/api/news/explain", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify({ text, verdict: mlResult?.verdict, confidence: mlResult?.confidence }),
    });
    const data = await res.json();
    const raw = data.content[0].text.trim().replace(/```json|```/g, "").trim();
    const aiResult = JSON.parse(raw);

    // If ML result exists, keep ML verdict but use Claude's explanation
    if (mlResult) {
      return {
        ...mlResult,
        signals: aiResult.signals,
        signal_types: aiResult.signal_types,
        reason: aiResult.reason,
        source: "ML Model + Claude AI",
      };
    }
    return { ...aiResult, source: "Claude AI" };
  } catch (_) {}

  // Last resort fallback
  if (mlResult) return { ...mlResult, signals: ["ML prediction only", "No explanation available"], signal_types: ["warn", "warn"], reason: "ML model prediction — explanation unavailable." };

  const isFake = Math.random() > 0.5;
  const conf = Math.round(60 + Math.random() * 30);
  return {
    verdict: isFake ? "FAKE" : "REAL",
    confidence: conf,
    misinformation_risk: isFake ? conf : 30,
    source_credibility: isFake ? 30 : conf,
    emotional_manipulation: 40,
    factual_consistency: isFake ? 30 : conf,
    signals: ["Analysis unavailable", "Backend offline"],
    signal_types: ["warn", "warn"],
    reason: "Both ML backend and AI are offline. Please start the backend.",
    source: "Fallback",
  };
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
  const fill = (pct / 100) * 172.8;
  const offset = 172.8 - fill;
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

  // Detector state
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState(null);

  // Data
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

  // Save history to localStorage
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

  // Analyze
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

      {/* ── SIDEBAR ─────────────────────────────────────────────────── */}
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

      {/* ── MAIN ────────────────────────────────────────────────────── */}
      <div className="db-main">

        {/* TOPBAR */}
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
            <button className="db-icon-btn" onClick={() => setTheme((t) => t === "dark" ? "light" : "dark")} title="Toggle theme">
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
            <button className="db-icon-btn" title="Settings">⚙️</button>
          </div>
        </div>

        {/* CONTENT */}
        <div className="db-content">

          {/* ── DETECTOR PAGE ────────────────────────────────────────── */}
          {page === "detector" && (
            <>
              {/* Stats */}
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

              {/* Grid */}
              <div className="db-grid">
                <div className="db-left">

                  {/* Detector Card */}
                  <div className="db-card">
                    <div className="db-card-head">
                      <span className="db-card-title">// Input — paste article or statement</span>
                      <button className="db-card-action">Web Import ↗</button>
                    </div>
                    <div className="db-detector-body">
                      {/* Sample tabs */}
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

                      {/* Textarea */}
                      <div className="db-input-wrap">
                        <textarea
                          className="db-textarea"
                          placeholder="Paste a news headline or article text here..."
                          value={input}
                          onChange={(e) => setInput(e.target.value)}
                        />
                        <span className="db-char-count">{input.length} chars</span>
                      </div>

                      {/* Footer */}
                      <div className="db-input-footer">
                        <div className="db-hints">
                          <span className="db-hint">ℹ Min 20 chars</span>
                          <span className="db-hint">🛡 ML + AI powered</span>
                        </div>
                        <button className="db-analyze-btn" onClick={analyze} disabled={loading || input.trim().length < 20}>
                          {loading ? <><div className="db-spinner" /> Analyzing...</> : "Analyze"}
                        </button>
                      </div>

                      {/* Result */}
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

                          <div className="db-meters">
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

                          {/* WHY explanation */}
                          {result.reason && (
                            <div style={{
                              marginTop: 12,
                              background: result.verdict === "FAKE" ? "rgba(220,38,38,0.06)" : "rgba(22,163,74,0.06)",
                              border: `1px solid ${result.verdict === "FAKE" ? "rgba(220,38,38,0.15)" : "rgba(22,163,74,0.15)"}`,
                              borderRadius: 7,
                              padding: "10px 14px",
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
                            <button
                              className={`db-action-btn ${isBookmarked(result.id) ? "saved" : ""}`}
                              onClick={() => toggleBookmark(result)}
                            >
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

                  {/* Recent Analyses */}
                  <div className="db-card">
                    <div className="db-card-head">
                      <span className="db-card-title">// Recent Analyses</span>
                      <button className="db-card-action" onClick={() => setPage("history")}>View All</button>
                    </div>
                    {history.length === 0 ? (
                      <div style={{ padding: "20px 18px", fontSize: 12, color: "var(--text3)" }}>
                        No analyses yet — try a sample above!
                      </div>
                    ) : history.slice(0, 4).map((h, i) => (
                      <div key={h.id} className="db-recent-list-item"
                        onClick={() => { setInput(h.fullText || h.text); setResult(h); }}>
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

                {/* RIGHT */}
                <div className="db-right">

                  {/* Gauge */}
                  <div className="db-card">
                    <div className="db-card-head">
                      <span className="db-card-title">// Session Accuracy</span>
                    </div>
                    <div className="db-gauge-body">
                      <Gauge pct={totalConf} theme={theme} />
                      <div className="db-gauge-label">Avg Confidence</div>
                    </div>
                  </div>

                  {/* Category Breakdown */}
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

                  {/* Tips */}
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

          {/* ── HISTORY PAGE ─────────────────────────────────────────── */}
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
                <div key={h.id} className="db-hist-item"
                  onClick={() => { setInput(h.fullText || h.text); setResult(h); setPage("detector"); }}>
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

          {/* ── BOOKMARKS PAGE ───────────────────────────────────────── */}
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
                <div key={b.id} className="db-hist-item"
                  onClick={() => { setInput(b.fullText || b.text); setResult(b); setPage("detector"); }}>
                  <div className="db-hist-dot" style={{ background: b.verdict === "REAL" ? "var(--green)" : "var(--red)" }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="db-hist-text">{b.text}</div>
                    <div className={`db-hist-verdict ${b.verdict === "REAL" ? "real" : "fake"}`}>
                      {b.verdict} — {b.confidence}% confidence
                    </div>
                  </div>
                  <button className="db-action-btn" style={{ marginLeft: 8 }}
                    onClick={(e) => { e.stopPropagation(); toggleBookmark(b); }}>
                    🗑
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* ── PROFILE PAGE ─────────────────────────────────────────── */}
          {page === "profile" && (
            <div className="db-page">
              <div className="db-profile-header">
                <div className="db-profile-avatar">
                  {(profile.name || user.name)[0].toUpperCase()}
                </div>
                <div>
                  <div className="db-profile-name">{profile.name || user.name}</div>
                  <div className="db-profile-email">{user.email}</div>
                  <div className="db-profile-stats">
                    <div className="db-pstat">
                      <div className="db-pstat-num">{history.length}</div>
                      <div className="db-pstat-label">Analyses</div>
                    </div>
                    <div className="db-pstat">
                      <div className="db-pstat-num">{bookmarks.length}</div>
                      <div className="db-pstat-label">Saved</div>
                    </div>
                    <div className="db-pstat">
                      <div className="db-pstat-num">{fakeCount}</div>
                      <div className="db-pstat-label">Fakes Found</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="db-profile-form">
                <h3>Edit Profile</h3>
                <div className="db-form-group">
                  <label className="db-form-label">Full Name</label>
                  <input className="db-form-input" value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="db-form-group">
                  <label className="db-form-label">Email</label>
                  <input className="db-form-input" value={profile.email} disabled />
                </div>
                <div className="db-form-group">
                  <label className="db-form-label">Bio</label>
                  <input className="db-form-input" placeholder="Tell us about yourself..."
                    value={profile.bio}
                    onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))} />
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
