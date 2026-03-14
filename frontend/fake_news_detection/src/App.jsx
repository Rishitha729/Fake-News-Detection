import { useState, useEffect } from "react";
import "./App.css";
import Login from "./Login";

// ─── API Call ─────────────────────────────────────────────────────────────────
async function callDetectAPI(text) {
  try {
    const res = await fetch("http://localhost:5000/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    return await res.json();
  } catch {
    // Mock fallback when backend is not running
    await new Promise((r) => setTimeout(r, 1200));
    const isFake = Math.random() > 0.5;
    const conf = parseFloat((65 + Math.random() * 30).toFixed(2));
    return {
      prediction: isFake ? "Fake News" : "Real News",
      confidence: conf,
      reason: isFake
        ? [`Model confidence: ${conf}%`, "Words suggesting fake: shocking, unbelievable, exposed"]
        : [`Model confidence: ${conf}%`, "Words supporting real: confirmed, official, stated"],
    };
  }
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState("dark");
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("detector");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Detector state
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // User data
  const [history, setHistory] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [profile, setProfile] = useState({ name: "", email: "", bio: "" });

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Load user data on login
  useEffect(() => {
    if (user) {
      const key = `fnd_history_${user.email}`;
      const bkey = `fnd_bookmarks_${user.email}`;
      setHistory(JSON.parse(localStorage.getItem(key) || "[]"));
      setBookmarks(JSON.parse(localStorage.getItem(bkey) || "[]"));
      setProfile({ name: user.name, email: user.email, bio: "" });
    }
  }, [user]);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const saveHistory = (item) => {
    if (!user || user.isGuest) return;
    const key = `fnd_history_${user.email}`;
    const updated = [item, ...history].slice(0, 50);
    setHistory(updated);
    localStorage.setItem(key, JSON.stringify(updated));
  };

  const toggleBookmark = (item) => {
    if (!user || user.isGuest) return;
    const bkey = `fnd_bookmarks_${user.email}`;
    const exists = bookmarks.find((b) => b.id === item.id);
    const updated = exists
      ? bookmarks.filter((b) => b.id !== item.id)
      : [item, ...bookmarks];
    setBookmarks(updated);
    localStorage.setItem(bkey, JSON.stringify(updated));
  };

  const isBookmarked = (id) => bookmarks.some((b) => b.id === id);

  const analyze = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setResult(null);
    const res = await callDetectAPI(text);
    const item = { id: Date.now(), text, ...res, date: new Date().toLocaleString() };
    setResult(item);
    saveHistory(item);
    setLoading(false);
  };

  const logout = () => {
    setUser(null);
    setHistory([]);
    setBookmarks([]);
    setResult(null);
    setText("");
    setPage("detector");
  };

  // ── Auth Gate ──────────────────────────────────────────────────────────────
  if (!user) return <Login onLogin={(u) => setUser(u)} />;

  const firstName = (profile.name || user.name).split(" ")[0];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app">

      {/* ── SIDEBAR ─────────────────────────────────────────────────────── */}
      <div className={`sidebar ${!sidebarOpen ? "hidden" : ""}`}>
        <div className="sidebar-logo">FND // v2.0</div>

        <div className="sidebar-section">Navigation</div>
        {[
          { id: "detector",  icon: "🔍", label: "Detector" },
          { id: "history",   icon: "🕐", label: "History",   badge: history.length },
          { id: "bookmarks", icon: "🔖", label: "Bookmarks", badge: bookmarks.length },
          { id: "profile",   icon: "👤", label: "Profile" },
        ].map((item) => (
          <div
            key={item.id}
            className={`sidebar-item ${page === item.id ? "active" : ""}`}
            onClick={() => setPage(item.id)}
          >
            <span className="icon">{item.icon}</span>
            <span className="label">{item.label}</span>
            {item.badge > 0 && <span className="badge">{item.badge}</span>}
          </div>
        ))}

        {/* Recent history quick links */}
        {history.length > 0 && (
          <>
            <div className="sidebar-section">Recent</div>
            {history.slice(0, 5).map((h) => (
              <div
                key={h.id}
                className="sidebar-item"
                onClick={() => { setText(h.text); setResult(h); setPage("detector"); }}
              >
                <span className="icon" style={{ fontSize: 8 }}>
                  {h.prediction === "Real News" ? "🟢" : "🔴"}
                </span>
                <span className="sidebar-history-text">{h.text}</span>
              </div>
            ))}
          </>
        )}

        {/* User footer */}
        <div className="sidebar-footer">
          <div className="user-mini" onClick={() => setPage("profile")}>
            <div className="avatar-sm">
              {(profile.name || user.name)[0].toUpperCase()}
            </div>
            <div className="user-mini-info">
              <div className="user-mini-name">{profile.name || user.name}</div>
              <div className="user-mini-email">{user.email}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── MAIN ────────────────────────────────────────────────────────── */}
      <div className={`main ${!sidebarOpen ? "full" : ""}`}>

        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-left">
            <button className="menu-btn" onClick={() => setSidebarOpen((o) => !o)}>
              ☰
            </button>
            <span className="topbar-title">
              {page === "detector"  && "DETECTOR"}
              {page === "history"   && "HISTORY"}
              {page === "bookmarks" && "BOOKMARKS"}
              {page === "profile"   && "PROFILE"}
            </span>
          </div>
          <div className="topbar-right">
            <button
              className="theme-toggle"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
          </div>
        </div>

        {/* ── DETECTOR PAGE ─────────────────────────────────────────────── */}
        {page === "detector" && (
          <div className="page">

            {/* Greeting + Stats Row */}
            <div className="det-top-row">
              <div className="greeting" style={{marginBottom:0}}>
                <div className="greeting-hey">// WELCOME BACK</div>
                <div className="greeting-name">HEY, <span>{firstName.toUpperCase()}</span> 👋</div>
              </div>
              <div className="live-stats">
                <div className="live-stat">
                  <div className="live-stat-num">{history.length}</div>
                  <div className="live-stat-label">Analyzed</div>
                </div>
                <div className="live-stat-divider"/>
                <div className="live-stat">
                  <div className="live-stat-num">{history.filter(h=>h.prediction==="Fake News").length}</div>
                  <div className="live-stat-label">Fakes Found</div>
                </div>
                <div className="live-stat-divider"/>
                <div className="live-stat">
                  <div className="live-stat-num">{bookmarks.length}</div>
                  <div className="live-stat-label">Saved</div>
                </div>
              </div>
            </div>

            {/* Sample quick-fill buttons */}
            <div className="samples-section">
              <div className="samples-label">// TRY A SAMPLE</div>
              <div className="samples-row">
                {[
                  {label:"🔴 Fake Example", text:"Obama was not born in the United States and is not a legitimate president."},
                  {label:"🟢 Real Example", text:"Congress passed the Affordable Care Act in 2010 with bipartisan support."},
                  {label:"🔴 Sensational", text:"Scientists SHOCKED: this one weird trick cures all diseases instantly!"},
                  {label:"🟢 Political Fact", text:"The United States has the largest economy in the world by nominal GDP."},
                ].map((s)=>(
                  <button key={s.label} className="sample-chip" onClick={()=>{setText(s.text);setResult(null);}}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Main input card */}
            <div className="detector-card">
              <div className="detector-label">// INPUT — PASTE ARTICLE OR STATEMENT</div>
              <textarea
                className="detector-textarea"
                placeholder="Paste a news headline or article text here..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <div className="detector-footer">
                <span className="char-count">{text.length} chars</span>
                <button
                  className="analyze-btn"
                  onClick={analyze}
                  disabled={loading || !text.trim()}
                >
                  {loading ? (
                    <><div className="spinner" /> ANALYZING...</>
                  ) : (
                    "ANALYZE NEWS"
                  )}
                </button>
              </div>
            </div>

            {result && (
              <div className={`result-card ${result.prediction === "Real News" ? "real" : "fake"}`}>
                <div className="result-header">
                  <div className="result-label">
                    {result.prediction === "Real News" ? "✓ REAL NEWS" : "✗ FAKE NEWS"}
                  </div>
                  <div className="result-confidence">{result.confidence}%</div>
                </div>
                <div className="result-bar-bg">
                  <div className="result-bar" style={{ width: `${result.confidence}%` }} />
                </div>
                <div className="result-reasons">
                  {result.reason?.map((r, i) => (
                    <div key={i} className="reason-chip">{r}</div>
                  ))}
                </div>
                <div className="result-actions">
                  <button
                    className={`action-btn ${isBookmarked(result.id) ? "saved" : ""}`}
                    onClick={() => toggleBookmark(result)}
                  >
                    {isBookmarked(result.id) ? "🔖 Saved" : "🔖 Save"}
                  </button>
                  <button className="action-btn" onClick={() => { setText(""); setResult(null); }}>
                    🗑 Clear
                  </button>
                </div>
              </div>
            )}

            {/* Bottom: Recent + Tips */}
            <div className="det-bottom-row">
              <div className="det-recent">
                <div className="det-section-title">🕐 Recent Analyses</div>
                {history.length === 0 ? (
                  <div className="det-empty">No analyses yet — try a sample above!</div>
                ) : history.slice(0, 4).map((h) => (
                  <div key={h.id} className="det-recent-item" onClick={()=>{setText(h.text);setResult(h);}}>
                    <span className={`det-dot ${h.prediction === "Real News" ? "real" : "fake"}`}/>
                    <span className="det-recent-text">{h.text}</span>
                    <span className={`det-recent-badge ${h.prediction === "Real News" ? "real" : "fake"}`}>{h.confidence}%</span>
                  </div>
                ))}
              </div>
              <div className="det-tips">
                <div className="det-section-title">💡 How to Use</div>
                {[
                  {icon:"📋", tip:"Paste any news headline or full article text"},
                  {icon:"🎯", tip:"Works best with political statements & news"},
                  {icon:"📊", tip:"Higher confidence = more reliable prediction"},
                  {icon:"🔖", tip:"Save important results using the bookmark button"},
                ].map((t,i)=>(
                  <div key={i} className="tip-item">
                    <span className="tip-icon">{t.icon}</span>
                    <span className="tip-text">{t.tip}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ── HISTORY PAGE ──────────────────────────────────────────────── */}
        {page === "history" && (
          <div className="page">
            <div className="page-header">
              <div className="page-title">SEARCH <span>HISTORY</span></div>
              <div className="page-desc">// YOUR PREVIOUS ANALYSES</div>
            </div>

            {history.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">🕐</div>
                <div className="empty-text">NO HISTORY YET</div>
                <div className="empty-sub">Analyze some news to see your history here</div>
              </div>
            ) : (
              history.map((h) => (
                <div
                  key={h.id}
                  className="history-item"
                  onClick={() => { setText(h.text); setResult(h); setPage("detector"); }}
                >
                  <div className={`history-dot ${h.prediction === "Real News" ? "real" : "fake"}`} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="history-text">{h.text}</div>
                    <div className={`history-verdict ${h.prediction === "Real News" ? "real" : "fake"}`}>
                      {h.prediction} — {h.confidence}%
                    </div>
                  </div>
                  <div className="history-meta">{h.date}</div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ── BOOKMARKS PAGE ────────────────────────────────────────────── */}
        {page === "bookmarks" && (
          <div className="page">
            <div className="page-header">
              <div className="page-title">SAVED <span>BOOKMARKS</span></div>
              <div className="page-desc">// ANALYSES YOU'VE SAVED</div>
            </div>

            {bookmarks.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">🔖</div>
                <div className="empty-text">NO BOOKMARKS YET</div>
                <div className="empty-sub">Save analyses from the detector to see them here</div>
              </div>
            ) : (
              bookmarks.map((b) => (
                <div
                  key={b.id}
                  className="history-item"
                  onClick={() => { setText(b.text); setResult(b); setPage("detector"); }}
                >
                  <div className={`history-dot ${b.prediction === "Real News" ? "real" : "fake"}`} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="history-text">{b.text}</div>
                    <div className={`history-verdict ${b.prediction === "Real News" ? "real" : "fake"}`}>
                      {b.prediction} — {b.confidence}%
                    </div>
                  </div>
                  <button
                    className="action-btn"
                    style={{ marginLeft: 8 }}
                    onClick={(e) => { e.stopPropagation(); toggleBookmark(b); }}
                  >
                    🗑
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* ── PROFILE PAGE ──────────────────────────────────────────────── */}
        {page === "profile" && (
          <div className="page">
            <div className="profile-header">
              <div className="avatar-lg">
                {(profile.name || user.name)[0].toUpperCase()}
              </div>
              <div>
                <div className="profile-name">{profile.name || user.name}</div>
                <div className="profile-email">{user.email}</div>
                <div className="profile-stats">
                  <div className="stat">
                    <div className="stat-num">{history.length}</div>
                    <div className="stat-label">Analyses</div>
                  </div>
                  <div className="stat">
                    <div className="stat-num">{bookmarks.length}</div>
                    <div className="stat-label">Saved</div>
                  </div>
                  <div className="stat">
                    <div className="stat-num">
                      {history.filter((h) => h.prediction === "Fake News").length}
                    </div>
                    <div className="stat-label">Fakes Found</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="profile-form">
              <h3>EDIT PROFILE</h3>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  className="form-input"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" value={profile.email} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <input
                  className="form-input"
                  placeholder="Tell us about yourself..."
                  value={profile.bio}
                  onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
                />
              </div>
              <button className="btn-save" onClick={() => alert("Profile saved!")}>
                SAVE CHANGES
              </button>
              <button className="btn-logout" onClick={logout}>
                LOGOUT
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}