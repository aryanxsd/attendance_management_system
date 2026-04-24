import Link from "next/link";

export default function HomePage() {
  return (
    <main className="page-shell">
      <section className="dashboard">
        <div className="dashboard-header card">
          <span className="pill">SkillBridge Prototype</span>
          <h1 className="hero-title">Role-based attendance tracking built to the assignment.</h1>
          <p className="hero-copy">
            This prototype keeps the scope tight: sign up, log in, route each role to the right dashboard, and
            connect every view to real backend data.
          </p>
          <div className="row" style={{ marginTop: 20 }}>
            <Link className="btn" href="/sign-up">Create account</Link>
            <Link className="btn secondary" href="/sign-in">Sign in</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
