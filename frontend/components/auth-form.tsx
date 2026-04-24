"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ROLE_OPTIONS } from "../lib/constants";
import { api, setToken } from "../lib/api";

type Role = "STUDENT" | "TRAINER" | "INSTITUTION" | "PROGRAMME_MANAGER" | "MONITORING_OFFICER";
type Institution = {
  id: string;
  name: string;
  region?: string | null;
};

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<Role>("STUDENT");
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [institutionsLoading, setInstitutionsLoading] = useState(false);

  useEffect(() => {
    if (mode !== "signup") return;

    async function loadInstitutions() {
      try {
        setInstitutionsLoading(true);
        const data = await api<Institution[]>("/institutions/public/list");
        setInstitutions(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load institutions");
      } finally {
        setInstitutionsLoading(false);
      }
    }

    void loadInstitutions();
  }, [mode]);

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
            institutionName: role === "INSTITUTION" ? String(form.get("institutionName") || "").trim() || undefined : undefined,
            institutionId:
              role === "STUDENT" || role === "TRAINER"
                ? String(form.get("institutionId") || "").trim() || undefined
                : undefined,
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

  const needsInstitutionSelection = role === "STUDENT" || role === "TRAINER";
  const createsInstitution = role === "INSTITUTION";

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
            <select
              id="role"
              name="role"
              value={role}
              onChange={(event) => {
                setRole(event.target.value as Role);
                setError(null);
              }}
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {createsInstitution ? (
            <div className="field">
              <label htmlFor="institutionName">Institution name</label>
              <input id="institutionName" name="institutionName" placeholder="Create a new institution name" required />
            </div>
          ) : null}

          {needsInstitutionSelection ? (
            <div className="field">
              <label htmlFor="institutionId">Institution</label>
              <select id="institutionId" name="institutionId" required disabled={institutionsLoading || institutions.length === 0}>
                <option value="">{institutionsLoading ? "Loading institutions..." : "Select an institution"}</option>
                {institutions.map((institution) => (
                  <option key={institution.id} value={institution.id}>
                    {institution.name}
                    {institution.region ? ` (${institution.region})` : ""}
                  </option>
                ))}
              </select>
              <p className="muted">Students and trainers must join an existing institution.</p>
            </div>
          ) : null}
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
