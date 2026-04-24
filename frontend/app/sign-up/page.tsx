import { AuthForm } from "../../components/auth-form";

export default function SignUpPage() {
  return (
    <main className="page-shell">
      <section className="auth-card card stack">
        <span className="pill">Sign up</span>
        <h1>Create a SkillBridge account</h1>
        <p className="muted">All five roles can register locally. Institution users can create a new institution during sign-up.</p>
        <AuthForm mode="signup" />
      </section>
    </main>
  );
}
