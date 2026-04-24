"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ROLE_OPTIONS } from "../lib/constants";
import { api, setToken } from "../lib/api";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    const payload =
      mode === "signup"
        ? {
            name: String(form.get("name")),
            email: String(form.get("email")),
            password: String(form.get("password")),
            role: String(form.get("role")),
            institutionName: String(form.get("institutionName") || "").trim() || undefined,
            institutionId: String(form.get("institutionId") || "").trim() || undefined,
          }
        : {
            email: String(form.get("email")),
            password: String(form.get("password")),
          };

    try {
      setLoading(true);
      setError(null);
      const response = await api<{ token: string }>(mode === "signup" ? "/auth/signup" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setToken(response.token);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      {mode === "signup" ? (
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" required />
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required minLength={8} />
      </div>
      {mode === "signup" ? (
        <>
          <div className="field">
            <label htmlFor="role">Role</label>
            <select id="role" name="role" defaultValue="STUDENT">
              {ROLE_OPTIONS.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="institutionName">Institution name</label>
            <input id="institutionName" name="institutionName" placeholder="Required for Institution role" />
          </div>
          <div className="field">
            <label htmlFor="institutionId">Institution ID</label>
            <input id="institutionId" name="institutionId" placeholder="Use this for Student or Trainer sign-up" />
          </div>
        </>
      ) : null}
      {error ? <p className="muted">{error}</p> : null}
      <button className="btn" type="submit" disabled={loading}>
        {loading ? "Please wait..." : mode === "signup" ? "Create account" : "Sign in"}
      </button>
      <p className="muted">
        {mode === "signup" ? (
          <>
            Already have an account? <Link href="/sign-in">Sign in</Link>
          </>
        ) : (
          <>
            Need an account? <Link href="/sign-up">Create one</Link>
          </>
        )}
      </p>
    </form>
  );
}
