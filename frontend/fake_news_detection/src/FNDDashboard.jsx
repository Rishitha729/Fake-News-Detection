import { useState, useEffect, useRef } from "react";

const SAMPLES = {
  fake: "BREAKING: Scientists confirm that 5G towers are causing mass mind control across major cities. Government sources deny this but leaked documents prove the conspiracy. Share before this gets deleted!",
  real: "New study published in the Journal of Medicine shows that regular exercise for 30 minutes a day can reduce risk of cardiovascular disease by up to 35% over 10 years.",
  sensational: "You WON'T BELIEVE what this doctor discovered about drinking water! Big Pharma doesn't want you to know this ONE weird trick that cures everything!",
  political: "The Indian Parliament passed the Digital India Act in the Winter Session 2024, aimed at regulating online platforms and data protection for citizens.",
};

const INITIAL_RECENT = [
  { id: 1, text: "Will I get fever from cold, cough and throat pain", verdict: "REAL", confidence: 93, time: "2 hours ago" },
  { id: 2, text: "I am studying in 2nd year 4...", verdict: "FAKE", confidence: 71, time: "3 hours ago" },
];

function MeterBar({ label, value, color }) {
  const colorMap = { red: "#dc2626", green: "#16a34a", yellow: "#b45309", blue: "#6366f1" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 11, color: "var(--text2)" }}>{label}</span>
        <span style={{ fontFamily: "monospace", fontSize: 11, color: "var(--text3)" }}>{value !== null ? `${value}%` : "—"}</span>
      </div>
      <div style={{ height: 4, background: "var(--surface3)", borderRadius: 99, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${value || 0}%`, background: colorMap[color], borderRadius: 99, transition: "width 0.8s cubic-bezier(0.16,1,0.3,1)" }} />
      </div>
    </div>
  );
}

function GaugeSVG({ theme }) {
  return (
    <svg width="140" height="80" viewBox="0 0 140 80">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#22c55e" />
        </linearGradient>
      </defs>
      <path d="M 15 75 A 55 55 0 0 1 125 75" fill="none" stroke={theme === "light" ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.07)"} strokeWidth="10" strokeLinecap="round" />
      <path d="M 15 75 A 55 55 0 0 1 125 75" fill="none" stroke="url(#g)" strokeWidth="10" strokeLinecap="round" strokeDasharray="172.8" strokeDashoffset="34.56" />
      <circle cx="105" cy="38" r="4" fill={theme === "light" ? "#111" : "#e8e8ef"} opacity="0.85" />
      <text x="70" y="65" textAnchor="middle" fill={theme === "light" ? "#111" : "#e8e8ef"} fontFamily="Georgia, serif" fontSize="22" fontWeight="700">80%</text>
    </svg>
  );
}

export default function FNDDashboard() {
  const [theme, setTheme] = useState("dark");
  const [input, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [recent, setRecent] = useState(INITIAL_RECENT);
  const [activeTab, setActiveTab] = useState(null);
  const nextId = useRef(3);

  const dark = theme === "dark";

  const css = {
    "--bg": dark ? "#0a0a0b" : "#f1f2f5",
    "--surface": dark ? "#111113" : "#ffffff",
    "--surface2": dark ? "#18181c" : "#f5f6f8",
    "--surface3": dark ? "#1f1f25" : "#eaecf0",
    "--border": dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)",
    "--border-bright": dark ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.15)",
    "--accent": "#e8410a",
    "--accent2": dark ? "#f97316" : "#ea6a1a",
    "--green": dark ? "#22c55e" : "#16a34a",
    "--red": dark ? "#ef4444" : "#dc2626",
    "--yellow": dark ? "#eab308" : "#b45309",
    "--text": dark ? "#e8e8ef" : "#111113",
    "--text2": dark ? "#8888a0" : "#4a4a60",
    "--text3": dark ? "#55556a" : "#9090aa",
  };

  async function analyze() {
    if (input.trim().length < 20) return alert("Please enter at least 20 characters.");
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `Analyze this news text for fake news. Respond ONLY with valid JSON, no markdown:
{"verdict":"FAKE or REAL","confidence":0,"misinformation_risk":0,"source_credibility":0,"emotional_manipulation":0,"factual_consistency":0,"signals":["s1","s2","s3"],"signal_types":["warn/ok/bad","warn/ok/bad","warn/ok/bad"]}
Text: "${input.replace(/"/g, '\\"')}"`
          }]
        })
      });
      const data = await res.json();
      const raw = data.content[0].text.trim().replace(/```json|```/g, "").trim();
      const r = JSON.parse(raw);
      setResult(r);
      setRecent(prev => [{
        id: nextId.current++,
        text: input.length > 55 ? input.slice(0, 52) + "..." : input,
        verdict: r.verdict,
        confidence: r.confidence,
        time: "Just now"
      }, ...prev].slice(0, 10));
    } catch (e) {
      alert("Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const signalColors = { warn: { bg: "rgba(180,83,9,0.08)", color: "var(--yellow)", border: "rgba(180,83,9,0.18)" }, ok: { bg: "rgba(22,163,74,0.08)", color: "var(--green)", border: "rgba(22,163,74,0.15)" }, bad: { bg: "rgba(220,38,38,0.08)", color: "var(--red)", border: "rgba(220,38,38,0.15)" } };

  return (
    <div style={{ ...css, display: "flex", height: "100vh", overflow: "hidden", background: "var(--bg)", color: "var(--text)", fontFamily: "'DM Sans', 'Segoe UI', sans-serif", transition: "background 0.25s, color 0.25s", fontSize: 14 }}>

      {/* SIDEBAR */}
      <aside style={{ width: 220, minWidth: 220, background: "var(--surface)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", padding: "24px 0", transition: "background 0.25s" }}>
        <div style={{ padding: "0 20px 24px", borderBottom: "1px solid var(--border)", marginBottom: 20 }}>
          <div style={{ fontFamily: "monospace", fontSize: 10, color: "var(--text3)", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>// system</div>
          <div style={{ fontWeight: 800, fontSize: 20, letterSpacing: "-0.02em" }}>FND <span style={{ color: "var(--accent)" }}>//</span> V2.0</div>
        </div>

        <div style={{ padding: "0 12px", marginBottom: 24 }}>
          <div style={{ fontFamily: "monospace", fontSize: 9, color: "var(--text3)", letterSpacing: "0.15em", textTransform: "uppercase", padding: "0 8px", marginBottom: 8 }}>Navigation</div>
          {[
            { label: "Detector", icon: "🔍", active: true },
            { label: "History", icon: "📋", badge: 2 },
            { label: "Bookmarks", icon: "🔖" },
            { label: "Profile", icon: "👤" },
          ].map(({ label, icon, active, badge }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", borderRadius: 7, cursor: "pointer", fontSize: 13, color: active ? "#fff" : "var(--text2)", background: active ? "var(--accent)" : "transparent", marginBottom: 2, transition: "all 0.15s" }}>
              <span style={{ fontSize: 12 }}>{icon}</span>
              {label}
              {badge && <span style={{ marginLeft: "auto", background: active ? "rgba(0,0,0,0.2)" : "var(--surface3)", color: active ? "rgba(255,255,255,0.65)" : "var(--text3)", fontFamily: "monospace", fontSize: 10, padding: "1px 6px", borderRadius: 4 }}>{badge}</span>}
            </div>
          ))}
        </div>

        <div style={{ padding: "0 12px", flex: 1, overflow: "hidden" }}>
          <div style={{ fontFamily: "monospace", fontSize: 9, color: "var(--text3)", letterSpacing: "0.15em", textTransform: "uppercase", padding: "0 8px", marginBottom: 8 }}>Recent</div>
          {recent.slice(0, 5).map(r => (
            <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", borderRadius: 6, cursor: "pointer", marginBottom: 2 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: r.verdict === "REAL" ? "var(--green)" : "var(--red)", flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: "var(--text2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.text}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: "auto", padding: "16px 12px 0", borderTop: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 8, borderRadius: 7, cursor: "pointer" }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, color: "#fff" }}>R</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: "var(--text)" }}>Rishi</div>
              <div style={{ fontSize: 10, color: "var(--text3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>rishi200607@gmail.com</div>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* TOPBAR */}
        <div style={{ height: 52, borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", padding: "0 28px", gap: 16, flexShrink: 0, background: "var(--surface)", transition: "background 0.25s" }}>
          <span style={{ fontFamily: "monospace", fontSize: 11, color: "var(--text3)", letterSpacing: "0.12em", textTransform: "uppercase" }}>// Detector</span>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--surface2)", border: "1px solid var(--border)", padding: "5px 12px", borderRadius: 99, fontSize: 11, color: "var(--text2)" }}>
              <div style={{ width: 6, height: 6, background: "var(--green)", borderRadius: "50%", animation: "pulse 2s infinite" }} />
              Model Online
            </div>
            <button onClick={() => setTheme(t => t === "dark" ? "light" : "dark")} title="Toggle theme" style={{ width: 32, height: 32, borderRadius: 7, background: "var(--surface2)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text2)", fontSize: 15 }}>
              {dark ? "☀️" : "🌙"}
            </button>
            {["⚙️", "🔔"].map((ic, i) => (
              <button key={i} style={{ width: 32, height: 32, borderRadius: 7, background: "var(--surface2)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 13 }}>{ic}</button>
            ))}
          </div>
        </div>

        {/* CONTENT */}
        <div style={{ flex: 1, overflowY: "auto", padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>

          {/* STATS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12 }}>
            {[
              { label: "Total Analyzed", value: recent.length, sub: "This session", accent: "linear-gradient(90deg,var(--accent),var(--accent2))" },
              { label: "Fakes Found", value: recent.filter(r => r.verdict === "FAKE").length, sub: `${Math.round(recent.filter(r => r.verdict === "FAKE").length / Math.max(recent.length,1)*100)}% of analyses`, accent: "var(--red)" },
              { label: "Verified Real", value: recent.filter(r => r.verdict === "REAL").length, sub: `${Math.round(recent.filter(r => r.verdict === "REAL").length / Math.max(recent.length,1)*100)}% of analyses`, accent: "var(--green)" },
              { label: "Bookmarked", value: 0, sub: "Save results to review", accent: "#6366f1" },
            ].map(({ label, value, sub, accent }) => (
              <div key={label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "18px 20px", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: accent }} />
                <div style={{ fontFamily: "monospace", fontSize: 9, color: "var(--text3)", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 10 }}>{label}</div>
                <div style={{ fontWeight: 700, fontSize: 28, lineHeight: 1, color: "var(--text)", marginBottom: 6 }}>{value}</div>
                <div style={{ fontSize: 11, color: "var(--text3)" }}>{sub}</div>
              </div>
            ))}
          </div>

          {/* MAIN GRID */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 16 }}>

            {/* LEFT */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              {/* DETECTOR CARD */}
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--text2)", letterSpacing: "0.12em", textTransform: "uppercase" }}>// Input — Paste article or statement</span>
                  <span style={{ fontSize: 11, color: "var(--accent2)", cursor: "pointer" }}>Web Import ↗</span>
                </div>
                <div style={{ padding: 20 }}>
                  {/* TABS */}
                  <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
                    {[
                      { key: "fake", label: "Fake Example", color: "var(--red)" },
                      { key: "real", label: "Real Example", color: "var(--green)" },
                      { key: "sensational", label: "Sensational", color: "var(--yellow)" },
                      { key: "political", label: "Political Fact", color: "var(--green)" },
                    ].map(({ key, label, color }) => (
                      <div key={key} onClick={() => { setText(SAMPLES[key]); setActiveTab(key); }} style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 6, background: activeTab === key ? "var(--surface3)" : "var(--surface2)", border: `1px solid ${activeTab === key ? "var(--border-bright)" : "var(--border)"}`, fontSize: 11, color: activeTab === key ? "var(--text)" : "var(--text2)", cursor: "pointer", transition: "all 0.15s" }}>
                        <div style={{ width: 5, height: 5, borderRadius: "50%", background: color }} />
                        {label}
                      </div>
                    ))}
                  </div>

                  {/* TEXTAREA */}
                  <div style={{ position: "relative", marginBottom: 14 }}>
                    <textarea value={input} onChange={e => setText(e.target.value)} placeholder="Paste a news headline or article text here..." style={{ width: "100%", background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, padding: "14px 16px", color: "var(--text)", fontFamily: "inherit", fontSize: 13, resize: "none", height: 130, outline: "none", lineHeight: 1.6, transition: "border-color 0.2s, background 0.25s" }} onFocus={e => e.target.style.borderColor = "var(--accent)"} onBlur={e => e.target.style.borderColor = "var(--border)"} />
                    <span style={{ position: "absolute", bottom: 10, right: 12, fontFamily: "monospace", fontSize: 10, color: "var(--text3)" }}>{input.length} chars</span>
                  </div>

                  {/* FOOTER */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", gap: 12 }}>
                      <span style={{ fontSize: 11, color: "var(--text3)" }}>ℹ Min 20 chars</span>
                      <span style={{ fontSize: 11, color: "var(--text3)" }}>🛡 AI-powered</span>
                    </div>
                    <button onClick={analyze} disabled={loading} style={{ background: "var(--accent)", color: "#fff", border: "none", padding: "10px 22px", borderRadius: 7, fontFamily: "monospace", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, display: "flex", alignItems: "center", gap: 8 }}>
                      {loading ? "Analyzing..." : "Analyze"}
                    </button>
                  </div>

                  {/* RESULT */}
                  {result && (
                    <div style={{ marginTop: 16, background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 8, padding: 16, animation: "fadeIn 0.3s ease" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ padding: "4px 10px", borderRadius: 5, fontFamily: "monospace", fontSize: 11, letterSpacing: "0.08em", fontWeight: 500, background: result.verdict === "FAKE" ? "rgba(220,38,38,0.1)" : "rgba(22,163,74,0.1)", color: result.verdict === "FAKE" ? "var(--red)" : "var(--green)", border: `1px solid ${result.verdict === "FAKE" ? "rgba(220,38,38,0.2)" : "rgba(22,163,74,0.2)"}` }}>{result.verdict}</span>
                          <span style={{ fontSize: 12, color: "var(--text2)" }}>{result.confidence > 80 ? "High-confidence detection" : result.confidence > 60 ? "Moderate confidence" : "Low confidence — verify manually"}</span>
                        </div>
                        <span style={{ fontFamily: "monospace", fontSize: 11, color: "var(--text3)" }}>{result.confidence}% confidence</span>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
                        <MeterBar label="Misinformation Risk" value={result.misinformation_risk} color="red" />
                        <MeterBar label="Source Credibility" value={result.source_credibility} color="green" />
                        <MeterBar label="Emotional Manipulation" value={result.emotional_manipulation} color="yellow" />
                        <MeterBar label="Factual Consistency" value={result.factual_consistency} color="blue" />
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {(result.signals || []).map((s, i) => {
                          const t = (result.signal_types || [])[i] || "warn";
                          const sc = signalColors[t] || signalColors.warn;
                          return <span key={i} style={{ padding: "3px 8px", borderRadius: 4, fontSize: 10, fontFamily: "monospace", background: sc.bg, color: sc.color, border: `1px solid ${sc.border}` }}>{s}</span>;
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* RECENT */}
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--text2)", letterSpacing: "0.12em", textTransform: "uppercase" }}>// Recent Analyses</span>
                  <span style={{ fontSize: 11, color: "var(--accent2)", cursor: "pointer" }}>View All</span>
                </div>
                {recent.map((r, i) => (
                  <div key={r.id} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 20px", borderBottom: i < recent.length - 1 ? "1px solid var(--border)" : "none", cursor: "pointer" }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: r.verdict === "REAL" ? "var(--green)" : "var(--red)", marginTop: 4, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, color: "var(--text)", marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.text}</div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ fontFamily: "monospace", fontSize: 10, color: r.verdict === "REAL" ? "var(--green)" : "var(--red)" }}>{r.confidence}% {r.verdict}</span>
                        <span style={{ fontSize: 10, color: "var(--text3)" }}>{r.time}</span>
                      </div>
                    </div>
                    <span style={{ color: "var(--text3)", marginTop: 2, fontSize: 12 }}>›</span>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT PANEL */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

              {/* GAUGE */}
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--text2)", letterSpacing: "0.12em", textTransform: "uppercase" }}>// Session Accuracy</span>
                </div>
                <div style={{ padding: 20, display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <GaugeSVG theme={theme} />
                  <div style={{ fontFamily: "monospace", fontSize: 10, color: "var(--text3)", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 8 }}>Detection Confidence</div>
                </div>
              </div>

              {/* BREAKDOWN */}
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--text2)", letterSpacing: "0.12em", textTransform: "uppercase" }}>// Category Breakdown</span>
                </div>
                <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
                  {[
                    { label: "Health", pct: 50, color: "var(--green)", count: 1 },
                    { label: "Education", pct: 50, color: "var(--red)", count: 1 },
                    { label: "Politics", pct: 0, color: "var(--accent)", count: 0 },
                    { label: "Science", pct: 0, color: "var(--yellow)", count: 0 },
                  ].map(({ label, pct, color, count }) => (
                    <div key={label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 12, color: "var(--text2)", width: 70, flexShrink: 0 }}>{label}</span>
                      <div style={{ flex: 1, height: 6, background: "var(--surface2)", borderRadius: 99, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 99 }} />
                      </div>
                      <span style={{ fontFamily: "monospace", fontSize: 11, color: "var(--text3)", width: 18, textAlign: "right" }}>{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* TIPS */}
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 10, color: "var(--text2)", letterSpacing: "0.12em", textTransform: "uppercase" }}>// Detection Tips</span>
                </div>
                <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    "Paste full article text for more accurate results",
                    "Headlines alone can be misleading — include context",
                    "Check emotional language — real news stays neutral",
                  ].map((tip, i) => (
                    <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <div style={{ width: 6, height: 6, background: "var(--accent)", borderRadius: "50%", marginTop: 5, flexShrink: 0 }} />
                      <span style={{ fontSize: 11, color: "var(--text2)", lineHeight: 1.6 }}>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(4px)} to{opacity:1;transform:translateY(0)} }
        * { box-sizing: border-box; }
        textarea::placeholder { color: var(--text3); }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--surface3); border-radius: 4px; }
      `}</style>
    </div>
  );
}
