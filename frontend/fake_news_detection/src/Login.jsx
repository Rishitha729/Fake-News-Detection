import { useState } from "react";
import "./Login.css";

export default function Login({ onLogin }) {
  const [modal, setModal] = useState(null); // 'signin' | 'register'
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const handle = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const openModal = (type) => {
    setModal(type);
    setForm({ name: "", email: "", password: "" });
    setError("");
  };

  const submit = async () => {
  setError("");

  if (modal === "register") {
    if (!form.name || !form.email || !form.password)
      return setError("All fields are required.");
  } else {
    if (!form.email || !form.password)
      return setError("Please fill all fields.");
  }

  try {
    const endpoint = modal === "register" ? "/api/auth/register" : "/api/auth/login";

    const res = await fetch(`http://localhost:5001${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        modal === "register"
          ? { name: form.name, email: form.email, password: form.password }
          : { email: form.email, password: form.password }
      ),
    });

    const data = await res.json();

    if (!res.ok) return setError(data.error || "Something went wrong.");

    onLogin(data.user);

  } catch (err) {
    setError("❌ Cannot connect to server. Is backend running?");
  }
};

  const guestLogin = () =>
    onLogin({ name: "Guest", email: "guest@demo.com", isGuest: true });

  const FEATURES = [
    { icon: "🔍", title: "Instant Detection", desc: "Paste any headline or article and get a real/fake verdict instantly." },
    { icon: "📊", title: "Confidence Score", desc: "Visual confidence meter shows how certain the model is." },
    { icon: "🤖", title: "ML + AI Powered", desc: "Python ML model with Claude AI fallback for best accuracy." },
    { icon: "🕐", title: "Search History", desc: "All your previous analyses saved and accessible." },
    { icon: "🔖", title: "Bookmarks", desc: "Save important analyses to revisit anytime." },
    { icon: "🌙", title: "Dark & Light Mode", desc: "Switch themes to match your preference." },
  ];

  return (
    <div className="login-page">
      {/* NAVBAR */}
      <nav className="ln-nav">
        <div className="ln-logo">
          <div className="ln-logo-dot" />
          FND // V2.0
        </div>
        <div className="ln-nav-actions">
          <button className="ln-btn-ghost" onClick={guestLogin}>Try as Guest</button>
          <button className="ln-btn-outline" onClick={() => openModal("signin")}>Sign In</button>
          <button className="ln-btn-primary" onClick={() => openModal("register")}>Get Started</button>
        </div>
      </nav>

      {/* HERO */}
      <section className="ln-hero">
        <div className="ln-badge">
          <div className="ln-badge-dot" />
          ML + AI Powered Detection
        </div>
        <h1 className="ln-title">
          Detect. Analyze.<br /><em>Stay Informed.</em>
        </h1>
        <p className="ln-sub">
          An AI-powered fake news detector using your trained ML model to analyze
          news headlines and articles instantly.
        </p>
        <div className="ln-btns">
          <button className="ln-hero-btn" onClick={() => openModal("register")}>
            Start Free Today
          </button>
          <button className="ln-hero-btn-outline" onClick={guestLogin}>
            👁 Preview Dashboard
          </button>
        </div>
        <div className="ln-stats">
          <div className="ln-stat">
            <div className="ln-stat-num">95%</div>
            <div className="ln-stat-label">Accuracy</div>
          </div>
          <div className="ln-stat">
            <div className="ln-stat-num">12k+</div>
            <div className="ln-stat-label">Trained On</div>
          </div>
          <div className="ln-stat">
            <div className="ln-stat-num">2</div>
            <div className="ln-stat-label">ML Models</div>
          </div>
          <div className="ln-stat">
            <div className="ln-stat-num">Free</div>
            <div className="ln-stat-label">Always</div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="ln-features">
        <div className="ln-feat-heading">Why Use This Tool?</div>
        <div className="ln-feat-sub">Everything you need to fight misinformation</div>
        <div className="ln-feat-grid">
          {FEATURES.map((f) => (
            <div className="ln-feat-card" key={f.title}>
              <div className="ln-feat-icon">{f.icon}</div>
              <div className="ln-feat-name">{f.title}</div>
              <div className="ln-feat-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* MODAL */}
      {modal && (
        <div className="ln-overlay" onClick={(e) => e.target.className === "ln-overlay" && setModal(null)}>
          <div className="ln-modal">
            <button className="ln-modal-close" onClick={() => setModal(null)}>✕</button>
            <div className="ln-modal-logo">Fake News <em>Detector</em></div>
            <div className="ln-modal-sub">
              {modal === "signin" ? "Welcome back! Sign in to continue." : "Create your free account."}
            </div>

            <div className="ln-modal-tabs">
              <button className={`ln-modal-tab ${modal === "signin" ? "active" : ""}`} onClick={() => { setModal("signin"); setError(""); }}>Sign In</button>
              <button className={`ln-modal-tab ${modal === "register" ? "active" : ""}`} onClick={() => { setModal("register"); setError(""); }}>Register</button>
            </div>

            {modal === "register" && (
              <div className="ln-field">
                <label className="ln-label">Full Name</label>
                <input className="ln-input" name="name" placeholder="Rishi Kumar" value={form.name} onChange={handle} />
              </div>
            )}
            <div className="ln-field">
              <label className="ln-label">Email</label>
              <input className="ln-input" name="email" type="email" placeholder="you@email.com" value={form.email} onChange={handle} />
            </div>
            <div className="ln-field">
              <label className="ln-label">Password</label>
              <input className="ln-input" name="password" type="password" placeholder="••••••••" value={form.password} onChange={handle} onKeyDown={(e) => e.key === "Enter" && submit()} />
            </div>

            {error && <div className="ln-error">⚠ {error}</div>}

            <button className="ln-submit" onClick={submit}>
              {modal === "signin" ? "Sign In" : "Create Account"}
            </button>

            <div className="ln-divider">or</div>
            <button className="ln-guest" onClick={guestLogin}>👤 Continue as Guest</button>
          </div>
        </div>
      )}
    </div>
  );
}
