"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/session";
import { loadAttempts } from "@/lib/store";
import { testById } from "@/data/contentMeta";
import { fetchResults, findTestTitleById, getCachedResults } from "@/lib/mocks";
import type { Attempt } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { REVISION_THRESHOLD } from "@/lib/scoring";

function mergeAttempts(remote: Attempt[], local: Attempt[]): Attempt[] {
  const seen = new Set(remote.map((r) => r.id));
  return [...remote, ...local.filter((l) => !seen.has(l.id))];
}

export default function ResultsListPage() {
  const session = useSession();
  const [attempts, setAttempts] = useState<Attempt[] | null>(() => {
    if (typeof window === "undefined") return null;
    return mergeAttempts(getCachedResults(), loadAttempts(session.userId));
  });

  useEffect(() => {
    const local = loadAttempts(session.userId);
    const cachedRemote = getCachedResults();
    setAttempts(mergeAttempts(cachedRemote, local));
    let active = true;

    fetchResults((syncedRemote) => {
      if (active && Array.isArray(syncedRemote)) {
        setAttempts(mergeAttempts(syncedRemote, loadAttempts(session.userId)));
      }
    })
      .then((remote) => {
        if (!active || !Array.isArray(remote) || remote.length === 0) return;
        setAttempts(mergeAttempts(remote, local));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [session.userId]);

  return (
    <div className="stack">
      <div>
        <h1 style={{ fontSize: "1.8rem" }}>My results</h1>
        <p>Every test you have submitted, newest first.</p>
      </div>

      {attempts === null ? (
        <div className="skeleton" style={{ height: 160 }} aria-busy="true" />
      ) : attempts.length === 0 ? (
        <div className="card">
          <h3>No results yet</h3>
          <p className="muted">Take a mock test and your result will be saved here.</p>
          <Link href="/student/mock-tests" className="btn btn-primary">
            Browse mock tests
          </Link>
        </div>
      ) : (
        <ul className="card">
          {attempts.map((a) => {
            const title = a.testTitle ?? findTestTitleById(a.testId) ?? testById(a.testId)?.title ?? a.testId;
            return (
              <li key={a.id} className="list-row" style={{ alignItems: "center" }}>
                <span>
                  <Link href={`/student/results/${a.id}`} style={{ fontWeight: 600 }}>
                    {title}
                  </Link>
                  <br />
                  <span className="muted">{formatDateTime(a.submittedAt)}</span>
                </span>
                <div className="result-score">
                  <span>
                    <strong style={{ color: "var(--ink)" }}>{a.result.percentage}%</strong>{" "}
                    <span className="muted">
                      {a.result.earned} of {a.result.total}
                    </span>
                  </span>
                  <div className={`bar ${a.result.percentage < REVISION_THRESHOLD ? "copper" : ""}`} aria-hidden="true">
                    <div style={{ width: `${a.result.percentage}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
