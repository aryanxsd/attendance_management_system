"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, clearToken, getToken } from "../lib/api";
import type { User } from "../types";

type AnyRecord = Record<string, unknown>;

export function DashboardShell() {
  const router = useRouter();
  const [me, setMe] = useState<User | null>(null);
  const [data, setData] = useState<AnyRecord | AnyRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        if (!getToken()) {
          router.replace("/sign-in");
          return;
        }

        const currentUser = await api<User>("/auth/me");
        setMe(currentUser);

        if (currentUser.role === "STUDENT") {
          setData(await api<AnyRecord[]>("/sessions/active/mine"));
          return;
        }

        if (currentUser.role === "TRAINER") {
          const batches = await api<AnyRecord[]>("/batches/mine/list");
          const sessions = await api<AnyRecord[]>("/sessions/active/mine");
          const attendanceBySession = await Promise.all(
            sessions.map(async (session) => {
              const detail = await api<AnyRecord>(`/sessions/${String(session.id)}/attendance`);
              return [String(session.id), detail] as const;
            })
          );
          setData({ batches, sessions, attendanceBySession: Object.fromEntries(attendanceBySession) });
          return;
        }

        if (currentUser.role === "INSTITUTION") {
          const overview = await api<AnyRecord>("/institutions/mine/overview");
          const summaries = await Promise.all(
            (((overview.batches as AnyRecord[]) || []).map(async (batch) => {
              const summary = await api<AnyRecord>(`/batches/${String(batch.id)}/summary`);
              return [String(batch.id), summary] as const;
            }))
          );
          setData({ ...overview, batchSummaries: Object.fromEntries(summaries) });
          return;
        }

        setData(await api<AnyRecord>("/programme/summary"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load dashboard");
      }
    }

    load();
  }, [router]);

  async function post(path: string, body: AnyRecord) {
    try {
      const response = await api<AnyRecord>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });

      if (typeof response.token === "string") {
        setNotice(`Invite token: ${response.token}`);
      } else if (typeof response.message === "string") {
        setNotice(response.message);
      } else {
        setNotice("Action completed successfully.");
      }

      if (!path.includes("/invite")) {
        window.location.reload();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }

  if (error) {
    return (
      <div className="dashboard">
        <div className="dashboard-header card">
          <h1>Dashboard unavailable</h1>
          <p className="muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="dashboard">
        <div className="dashboard-header card">
          <h1>Loading dashboard...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header card">
        <div className="row">
          <div>
            <span className="pill">{me.role.replaceAll("_", " ")}</span>
            <h1>{me.name}</h1>
            <p className="muted">
              {me.email}
              {me.institution?.name ? ` • ${me.institution.name}` : ""}
            </p>
          </div>
          <button
            className="btn secondary"
            onClick={() => {
              clearToken();
              router.push("/sign-in");
            }}
          >
            Sign out
          </button>
        </div>
      </div>

      {notice ? (
        <div className="card panel">
          <strong>Latest update</strong>
          <p className="muted">{notice}</p>
        </div>
      ) : null}

      {me.role === "STUDENT" && Array.isArray(data) ? <StudentView sessions={data} onPost={post} /> : null}
      {me.role === "TRAINER" && !Array.isArray(data) && data ? <TrainerView data={data} onPost={post} /> : null}
      {me.role === "INSTITUTION" && !Array.isArray(data) && data ? <InstitutionView data={data} onPost={post} /> : null}
      {me.role === "PROGRAMME_MANAGER" && !Array.isArray(data) && data ? <ProgrammeView data={data} readOnly={false} /> : null}
      {me.role === "MONITORING_OFFICER" && !Array.isArray(data) && data ? <ProgrammeView data={data} readOnly /> : null}
    </div>
  );
}

function StudentView({
  sessions,
  onPost,
}: {
  sessions: AnyRecord[];
  onPost: (path: string, body: AnyRecord) => Promise<void>;
}) {
  return (
    <section className="grid">
      <div className="card panel stack">
        <h2>Active sessions</h2>
        {sessions.map((session) => (
          <div key={String(session.id)} className="card panel">
            <strong>{String(session.title)}</strong>
            <p className="muted">
              {String((session.batch as AnyRecord)?.name || "")} • {String(session.date).slice(0, 10)} •{" "}
              {String(session.startTime)}-{String(session.endTime)}
            </p>
            <div className="row">
              <button className="btn" onClick={() => onPost("/attendance/mark", { sessionId: session.id, status: "PRESENT" })}>
                Mark present
              </button>
              <button className="btn secondary" onClick={() => onPost("/attendance/mark", { sessionId: session.id, status: "LATE" })}>
                Mark late
              </button>
            </div>
          </div>
        ))}
        {!sessions.length ? <p className="muted">No sessions assigned yet.</p> : null}
      </div>

      <div className="card panel stack">
        <h2>Join batch</h2>
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void onPost(`/batches/${String(form.get("batchId"))}/join`, {
              token: form.get("token"),
            });
          }}
        >
          <div className="field">
            <label>Batch ID</label>
            <input name="batchId" required />
          </div>
          <div className="field">
            <label>Invite token</label>
            <input name="token" required />
          </div>
          <button className="btn secondary" type="submit">
            Join batch
          </button>
        </form>
      </div>
    </section>
  );
}

function TrainerView({
  data,
  onPost,
}: {
  data: AnyRecord;
  onPost: (path: string, body: AnyRecord) => Promise<void>;
}) {
  const batches = (data.batches as AnyRecord[]) || [];
  const sessions = (data.sessions as AnyRecord[]) || [];
  const attendanceBySession = (data.attendanceBySession as Record<string, AnyRecord>) || {};

  return (
    <section className="grid">
      <div className="card panel stack">
        <h2>Create batch</h2>
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void onPost("/batches", {
              name: form.get("name"),
            });
          }}
        >
          <div className="field">
            <label>Batch name</label>
            <input name="name" required />
          </div>
          <button className="btn" type="submit">
            Create batch
          </button>
        </form>
      </div>

      <div className="card panel stack">
        <h2>Create session</h2>
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void onPost("/sessions", {
              batchId: form.get("batchId"),
              title: form.get("title"),
              date: form.get("date"),
              startTime: form.get("startTime"),
              endTime: form.get("endTime"),
            });
          }}
        >
          <div className="field">
            <label>Batch</label>
            <select name="batchId">
              {batches.map((batch) => (
                <option key={String(batch.id)} value={String(batch.id)}>
                  {String(batch.name)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Title</label>
            <input name="title" required />
          </div>
          <div className="field">
            <label>Date</label>
            <input name="date" type="date" required />
          </div>
          <div className="row">
            <div className="field" style={{ width: "100%" }}>
              <label>Start time</label>
              <input name="startTime" type="time" required />
            </div>
            <div className="field" style={{ width: "100%" }}>
              <label>End time</label>
              <input name="endTime" type="time" required />
            </div>
          </div>
          <button className="btn" type="submit">
            Create session
          </button>
        </form>
      </div>

      <div className="card panel stack">
        <h2>Batch invite links</h2>
        {batches.map((batch) => (
          <div key={String(batch.id)} className="row">
            <span>
              {String(batch.name)}
              <br />
              <span className="muted">Batch ID: {String(batch.id)}</span>
            </span>
            <button className="btn secondary" onClick={() => onPost(`/batches/${batch.id}/invite`, { reusable: true })}>
              Generate invite
            </button>
          </div>
        ))}
      </div>

      <div className="card panel stack">
        <h2>My sessions</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Batch</th>
              <th>Attendance</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <TrainerSessionRow key={String(session.id)} session={session} attendanceDetail={attendanceBySession[String(session.id)]} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function TrainerSessionRow({ session, attendanceDetail }: { session: AnyRecord; attendanceDetail?: AnyRecord }) {
  const attendanceRecords = ((attendanceDetail?.attendance as AnyRecord[]) || []).length;

  return (
    <tr>
      <td>{String(session.title)}</td>
      <td>{String((session.batch as AnyRecord)?.name || "")}</td>
      <td>{attendanceRecords} records</td>
    </tr>
  );
}

function InstitutionView({
  data,
  onPost,
}: {
  data: AnyRecord;
  onPost: (path: string, body: AnyRecord) => Promise<void>;
}) {
  const users = (data.users as AnyRecord[]) || [];
  const batches = (data.batches as AnyRecord[]) || [];
  const batchSummaries = (data.batchSummaries as Record<string, AnyRecord>) || {};

  return (
    <section className="grid">
      <div className="card panel stack">
        <h2>Create batch</h2>
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void onPost("/batches", {
              name: form.get("name"),
            });
          }}
        >
          <div className="field">
            <label>Batch name</label>
            <input name="name" required />
          </div>
          <button className="btn" type="submit">
            Create batch
          </button>
        </form>
      </div>

      <div className="card panel stack">
        <h2>Institution teams</h2>
        <p className="muted">Trainers under this institution</p>
        {users
          .filter((user) => user.role === "TRAINER")
          .map((user) => (
            <div className="row" key={String(user.id)}>
              <span>{String(user.name)}</span>
              <span className="muted">{String(user.email)}</span>
            </div>
          ))}
      </div>

      <div className="card panel stack">
        <h2>Batches</h2>
        {batches.map((batch) => (
          <div key={String(batch.id)} className="card panel">
            <strong>{String(batch.name)}</strong>
            <p className="muted">
              Trainers:{" "}
              {((batch.trainers as AnyRecord[]) || []).map((item) => String((item.trainer as AnyRecord)?.name || "")).join(", ") ||
                "None assigned"}
            </p>
            <p className="muted">Batch ID: {String(batch.id)}</p>
            <p className="muted">
              Attendance rate: {String(batchSummaries[String(batch.id)]?.attendanceRate || 0)}% • Sessions:{" "}
              {String(batchSummaries[String(batch.id)]?.sessionCount || 0)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ProgrammeView({ data, readOnly }: { data: AnyRecord; readOnly: boolean }) {
  const institutions = (data.institutions as AnyRecord[]) || [];

  return (
    <section className="grid">
      <div className="card panel stack">
        <h2>{readOnly ? "Read-only programme summary" : "Programme summary"}</h2>
        <p className="muted">Average attendance rate: {String(data.averageAttendanceRate)}%</p>
        <table className="table">
          <thead>
            <tr>
              <th>Institution</th>
              <th>Batches</th>
              <th>Attendance rate</th>
            </tr>
          </thead>
          <tbody>
            {institutions.map((institution) => (
              <tr key={String(institution.institutionId)}>
                <td>{String(institution.institutionName)}</td>
                <td>{String(institution.batchCount)}</td>
                <td>{String(institution.attendanceRate)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        {readOnly ? <p className="muted">Monitoring Officers can view data only. No create or edit actions are shown.</p> : null}
      </div>
    </section>
  );
}
