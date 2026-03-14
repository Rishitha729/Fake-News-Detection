import { useState } from "react";

export default function Login({ onLogin }) {
  const [modal, setModal] = useState(null); // 'signin' | 'register' | null
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  const handle = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = () => {
    setError("");
    const users = JSON.parse(localStorage.getItem("fnd_users") || "[]");

    if (modal === "register") {
      if (!form.name || !form.email || !form.password)
        return setError("All fields are required");
      if (users.find((u) => u.email === form.email))
        return setError("Email already registered");
      const newUser = { name: form.name, email: form.email, password: form.password };
      localStorage.setItem("fnd_users", JSON.stringify([...users, newUser]));
      onLogin(newUser);
    } else {
      if (!form.email || !form.password)
        return setError("Please fill all fields");
      const user = users.find(
        (u) => u.email === form.email && u.password === form.password
      );
      if (!user) return setError("Invalid email or password");
      onLogin(user);
    }
  };

  const openModal = (type) => {
    setModal(type);
    setForm({ name: "", email: "", password: "" });
    setError("");
  };

  const guestLogin = () =>
    onLogin({ name: "Guest", email: "guest@demo.com", isGuest: true });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Syne:wght@700;800&display=swap');

        html, body, #root {
          background: #f8f6f2 !important;
          min-height: 100vh;
          width: 100%;
          margin: 0; padding: 0;
        }
        .lp-body * { box-sizing: border-box; margin: 0; padding: 0; }
        .lp-body {
          font-family: 'Inter', sans-serif;
          background: #f8f6f2;
          color: #1a1a1a;
          min-height: 100vh;
          width: 100%;
        }

        /* NAVBAR */
        .lp-nav {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0 60px; height: 68px;
          background: #fff; border-bottom: 1px solid #e8e4df;
          position: sticky; top: 0; z-index: 100;
        }
        .lp-logo {
          display: flex; align-items: center; gap: 10px;
          font-family: 'Syne', sans-serif; font-size: 19px; font-weight: 800;
          color: #1a1a1a; cursor: pointer;
        }
        .lp-logo-icon {
          width: 36px; height: 36px; background: #1a1a1a; border-radius: 10px;
          display: flex; align-items: center; justify-content: center; font-size: 18px;
        }
        .lp-logo em { color: #e84c1e; font-style: normal; }
        .lp-nav-right { display: flex; align-items: center; gap: 10px; }
        .nav-ghost {
          background: none; border: none; color: #666; font-family: 'Inter';
          font-size: 14px; font-weight: 500; cursor: pointer; padding: 8px 16px;
          border-radius: 8px; transition: all 0.2s;
        }
        .nav-ghost:hover { background: #f0ece8; color: #1a1a1a; }
        .nav-outline {
          background: none; border: 1.5px solid #1a1a1a; color: #1a1a1a;
          font-family: 'Inter'; font-size: 14px; font-weight: 600; cursor: pointer;
          padding: 8px 20px; border-radius: 8px; transition: all 0.2s;
        }
        .nav-outline:hover { background: #1a1a1a; color: #fff; }
        .nav-primary {
          background: #e84c1e; border: none; color: #fff;
          font-family: 'Inter'; font-size: 14px; font-weight: 600; cursor: pointer;
          padding: 9px 22px; border-radius: 8px; transition: all 0.2s;
        }
        .nav-primary:hover { background: #cf3f14; transform: translateY(-1px); }

        /* HERO */
        .lp-hero {
          display: flex; flex-direction: column; align-items: center;
          text-align: center; padding: 80px 24px 60px;
        }
        .hero-badge {
          display: inline-flex; align-items: center; gap: 6px;
          background: #fff; border: 1px solid #e0dbd4; border-radius: 99px;
          padding: 6px 16px; font-size: 13px; font-weight: 500; color: #555;
          margin-bottom: 28px;
        }
        .hero-title {
          font-family: 'Syne', sans-serif;
          font-size: clamp(44px, 7vw, 78px);
          font-weight: 800; line-height: 1.05; letter-spacing: -2px;
          color: #1a1a1a; margin-bottom: 20px; max-width: 800px;
        }
        .hero-title em { color: #e84c1e; font-style: normal; }
        .hero-sub {
          font-size: 17px; color: #666; line-height: 1.7;
          max-width: 520px; margin-bottom: 36px; font-weight: 400;
        }
        .hero-btns {
          display: flex; gap: 12px; flex-wrap: wrap;
          justify-content: center; margin-bottom: 56px;
        }
        .btn-big {
          background: #1a1a1a; color: #fff; border: none;
          font-family: 'Inter'; font-size: 15px; font-weight: 600;
          padding: 14px 32px; border-radius: 10px; cursor: pointer; transition: all 0.2s;
        }
        .btn-big:hover { background: #333; transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.15); }
        .btn-outline-big {
          background: #fff; color: #1a1a1a; border: 1.5px solid #ddd;
          font-family: 'Inter'; font-size: 15px; font-weight: 600;
          padding: 14px 32px; border-radius: 10px; cursor: pointer;
          transition: all 0.2s; display: flex; align-items: center; gap: 8px;
        }
        .btn-outline-big:hover { border-color: #999; transform: translateY(-2px); }

        /* STATS */
        .hero-stats {
          display: flex; gap: 40px; align-items: center; justify-content: center;
          padding: 28px 40px; background: #fff; border: 1px solid #e8e4df;
          border-radius: 16px; max-width: 640px; width: 100%; flex-wrap: wrap;
        }
        .h-stat { text-align: center; }
        .h-stat-num {
          font-family: 'Syne', sans-serif; font-size: 28px; font-weight: 800; color: #e84c1e;
        }
        .h-stat-label { font-size: 12px; color: #888; font-weight: 500; margin-top: 2px; }
        .h-stat-div { width: 1px; height: 40px; background: #e8e4df; }

        /* FEATURES */
        .lp-features { padding: 64px 60px; max-width: 1100px; margin: 0 auto; }
        .feat-title {
          font-family: 'Syne', sans-serif; font-size: 36px; font-weight: 800;
          text-align: center; margin-bottom: 8px; letter-spacing: -1px;
        }
        .feat-sub { text-align: center; color: #888; font-size: 15px; margin-bottom: 48px; }
        .feat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
        .feat-card {
          background: #fff; border: 1px solid #e8e4df; border-radius: 14px;
          padding: 28px; transition: all 0.2s;
        }
        .feat-card:hover { border-color: #e84c1e; transform: translateY(-3px); box-shadow: 0 12px 32px rgba(232,76,30,0.08); }
        .feat-icon {
          width: 44px; height: 44px; background: #fff5f2; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          font-size: 22px; margin-bottom: 16px;
        }
        .feat-name { font-family: 'Syne', sans-serif; font-size: 16px; font-weight: 700; margin-bottom: 8px; }
        .feat-desc { font-size: 13px; color: #777; line-height: 1.6; }

        /* CTA */
        .lp-cta {
          background: #1a1a1a; color: #fff; text-align: center;
          padding: 60px 24px; margin: 0 60px 60px; border-radius: 20px;
        }
        .cta-title {
          font-family: 'Syne', sans-serif; font-size: 36px; font-weight: 800;
          margin-bottom: 12px; letter-spacing: -1px;
        }
        .cta-title em { color: #e84c1e; font-style: normal; }
        .cta-sub { color: #aaa; font-size: 15px; margin-bottom: 28px; }
        .cta-btn {
          background: #e84c1e; color: #fff; border: none;
          font-family: 'Inter'; font-size: 15px; font-weight: 600;
          padding: 14px 36px; border-radius: 10px; cursor: pointer; transition: all 0.2s;
        }
        .cta-btn:hover { background: #cf3f14; transform: translateY(-2px); }

        /* MODAL */
        .lp-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.45);
          backdrop-filter: blur(4px); z-index: 200;
          display: flex; align-items: center; justify-content: center;
          animation: fadeIn 0.2s ease;
        }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .lp-modal {
          background: #fff; border-radius: 20px; padding: 40px;
          width: 420px; max-width: 95vw; position: relative;
          animation: slideUp 0.25s ease;
          box-shadow: 0 24px 80px rgba(0,0,0,0.2);
        }
        @keyframes slideUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        .modal-close {
          position: absolute; top: 16px; right: 16px;
          background: #f0ece8; border: none; width: 32px; height: 32px;
          border-radius: 8px; font-size: 16px; cursor: pointer;
          display: flex; align-items: center; justify-content: center; transition: background 0.2s;
        }
        .modal-close:hover { background: #e0dbd4; }
        .modal-logo { font-family: 'Syne', sans-serif; font-size: 22px; font-weight: 800; margin-bottom: 4px; }
        .modal-logo em { color: #e84c1e; font-style: normal; }
        .modal-sub { font-size: 13px; color: #888; margin-bottom: 24px; }
        .modal-tabs {
          display: flex; gap: 4px; background: #f0ece8; padding: 4px;
          border-radius: 10px; margin-bottom: 20px;
        }
        .modal-tab {
          flex: 1; padding: 8px; border-radius: 8px; border: none; background: none;
          color: #888; font-family: 'Inter'; font-size: 13px; font-weight: 600;
          cursor: pointer; transition: all 0.2s;
        }
        .modal-tab.active { background: #fff; color: #1a1a1a; box-shadow: 0 1px 4px rgba(0,0,0,0.1); }
        .m-field { margin-bottom: 14px; }
        .m-label {
          display: block; font-size: 11px; font-weight: 600; color: #888;
          letter-spacing: 1px; text-transform: uppercase; margin-bottom: 6px;
        }
        .m-input {
          width: 100%; background: #f8f6f2; border: 1.5px solid #e8e4df; color: #1a1a1a;
          padding: 11px 14px; border-radius: 8px; font-family: 'Inter'; font-size: 14px;
          outline: none; transition: border-color 0.2s;
        }
        .m-input:focus { border-color: #e84c1e; background: #fff; }
        .m-error {
          background: #fff5f2; border: 1px solid #fcc; color: #c0392b;
          font-size: 12px; padding: 8px 12px; border-radius: 6px;
          margin-bottom: 12px; font-weight: 500;
        }
        .m-submit {
          width: 100%; background: #1a1a1a; color: #fff; border: none; padding: 13px;
          border-radius: 9px; font-family: 'Inter'; font-size: 14px; font-weight: 700;
          cursor: pointer; transition: all 0.2s; margin-top: 6px;
        }
        .m-submit:hover { background: #333; transform: translateY(-1px); }
        .m-divider {
          display: flex; align-items: center; gap: 12px;
          margin: 14px 0; color: #bbb; font-size: 12px;
        }
        .m-divider::before, .m-divider::after { content:''; flex:1; height:1px; background:#e8e4df; }
        .m-guest {
          width: 100%; background: #fff; border: 1.5px solid #e8e4df; color: #555;
          padding: 11px; border-radius: 9px; font-family: 'Inter'; font-size: 13px;
          font-weight: 500; cursor: pointer; transition: all 0.2s;
          display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .m-guest:hover { border-color: #bbb; color: #1a1a1a; }

        @media (max-width: 768px) {
          .lp-nav { padding: 0 20px; }
          .lp-features { padding: 40px 20px; }
          .feat-grid { grid-template-columns: 1fr; }
          .lp-cta { margin: 0 20px 40px; }
        }
      `}</style>

      <div className="lp-body">
        {/* NAVBAR */}
        <nav className="lp-nav">
          <div className="lp-logo">
            <div className="lp-logo-icon">📰</div>
            Fake News <em>Detector</em>
          </div>
          <div className="lp-nav-right">
            <button className="nav-ghost" onClick={guestLogin}>Try as Guest</button>
            <button className="nav-outline" onClick={() => openModal("signin")}>Sign In</button>
            <button className="nav-primary" onClick={() => openModal("register")}>Get Started</button>
          </div>
        </nav>

        {/* HERO */}
        <section className="lp-hero">
          <div className="hero-badge">🤖 Powered by ML + TF-IDF Vectorization</div>
          <h1 className="hero-title">
            Detect. Analyze.<br /><em>Stay Informed.</em>
          </h1>
          <p className="hero-sub">
            An AI-powered fake news detector using logistic regression to analyze
            political statements and news headlines instantly.
          </p>
          <div className="hero-btns">
            <button className="btn-big" onClick={() => openModal("register")}>
              Start Free Today
            </button>
            <button className="btn-outline-big" onClick={guestLogin}>
              👁 Preview Dashboard
            </button>
          </div>
          <div className="hero-stats">
            <div className="h-stat"><div className="h-stat-num">95%</div><div className="h-stat-label">Model Accuracy</div></div>
            <div className="h-stat-div" />
            <div className="h-stat"><div className="h-stat-num">12k+</div><div className="h-stat-label">Articles Trained</div></div>
            <div className="h-stat-div" />
            <div className="h-stat"><div className="h-stat-num">2</div><div className="h-stat-label">ML Models</div></div>
            <div className="h-stat-div" />
            <div className="h-stat"><div className="h-stat-num">Free</div><div className="h-stat-label">Always</div></div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="lp-features">
          <div className="feat-title">Why Use This Tool?</div>
          <div className="feat-sub">Everything you need to fight misinformation</div>
          <div className="feat-grid">
            {[
              { icon: "🔍", title: "Instant Analysis", desc: "Paste any headline or article and get a real/fake verdict under a second." },
              { icon: "📊", title: "Confidence Score", desc: "See how confident the model is with a percentage score and visual bar." },
              { icon: "💡", title: "Keyword Insights", desc: "Understand which words influenced the prediction — full transparency." },
              { icon: "🕐", title: "Search History", desc: "All your previous analyses are saved and accessible from the sidebar." },
              { icon: "🔖", title: "Bookmark Results", desc: "Save important analyses to revisit later with a single click." },
              { icon: "🌙", title: "Dark & Light Mode", desc: "Switch between dark and light themes to match your preference anytime." },
            ].map((f) => (
              <div className="feat-card" key={f.title}>
                <div className="feat-icon">{f.icon}</div>
                <div className="feat-name">{f.title}</div>
                <div className="feat-desc">{f.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <div className="lp-cta">
          <div className="cta-title">Ready to spot <em>fake news?</em></div>
          <div className="cta-sub">Create a free account and start analyzing in 30 seconds.</div>
          <button className="cta-btn" onClick={() => openModal("register")}>
            Create Free Account →
          </button>
        </div>
      </div>

      {/* MODAL */}
      {modal && (
        <div className="lp-overlay" onClick={(e) => e.target.className === "lp-overlay" && setModal(null)}>
          <div className="lp-modal">
            <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            <div className="modal-logo">Fake News <em>Detector</em></div>
            <div className="modal-sub">
              {modal === "signin" ? "Welcome back! Sign in to continue." : "Create your free account today."}
            </div>
            <div className="modal-tabs">
              <button className={`modal-tab ${modal === "signin" ? "active" : ""}`} onClick={() => { setModal("signin"); setError(""); }}>Sign In</button>
              <button className={`modal-tab ${modal === "register" ? "active" : ""}`} onClick={() => { setModal("register"); setError(""); }}>Register</button>
            </div>
            {modal === "register" && (
              <div className="m-field">
                <label className="m-label">Full Name</label>
                <input className="m-input" name="name" placeholder="Rishi Kumar" value={form.name} onChange={handle} />
              </div>
            )}
            <div className="m-field">
              <label className="m-label">Email</label>
              <input className="m-input" name="email" type="email" placeholder="you@email.com" value={form.email} onChange={handle} />
            </div>
            <div className="m-field">
              <label className="m-label">Password</label>
              <input className="m-input" name="password" type="password" placeholder="••••••••" value={form.password} onChange={handle} onKeyDown={(e) => e.key === "Enter" && submit()} />
            </div>
            {error && <div className="m-error">⚠ {error}</div>}
            <button className="m-submit" onClick={submit}>
              {modal === "signin" ? "SIGN IN" : "CREATE ACCOUNT"}
            </button>
            <div className="m-divider">or</div>
            <button className="m-guest" onClick={guestLogin}>👤 Continue as Guest</button>
          </div>
        </div>
      )}
    </>
  );
}
