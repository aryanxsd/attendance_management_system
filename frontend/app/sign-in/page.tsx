import { AuthForm } from "../../components/auth-form";

export default function SignInPage() {
  return (
    <main className="page-shell">
      <section className="auth-card card stack">
        <span className="pill">Sign in</span>
        <h1>Access your SkillBridge dashboard</h1>
        <p className="muted">Use one of the seeded demo accounts or a locally created user.</p>
        <AuthForm mode="login" />
      </section>
    </main>
  );
}
