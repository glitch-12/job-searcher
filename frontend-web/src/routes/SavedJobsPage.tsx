import { useEffect, useState } from "react";
import type { SavedJobListing } from "@job-matcher/shared";
import { ApiError, api } from "../lib/api";
import { useAuthStore } from "../store/authStore";

function matchBadgeClass(score: number): string {
  if (score >= 70) return "match-badge match-badge--high";
  if (score >= 40) return "match-badge match-badge--medium";
  return "match-badge match-badge--low";
}

export function SavedJobsPage() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [jobs, setJobs] = useState<SavedJobListing[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    api
      .savedJobs(accessToken)
      .then(setJobs)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Something went wrong"));
  }, [accessToken]);

  async function handleUnsave(externalJobId: string) {
    if (!accessToken) return;
    try {
      await api.unsaveJob(accessToken, externalJobId);
      setJobs((current) => current?.filter((job) => job.externalJobId !== externalJobId) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't remove this job");
    }
  }

  return (
    <div className="page page--wide">
      <div className="page-header">
        <h1>Saved jobs</h1>
      </div>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      {jobs === null && !error && <p className="empty-state">Loading...</p>}
      {jobs && jobs.length === 0 && <p className="empty-state">No saved jobs yet.</p>}

      {jobs && jobs.length > 0 && (
        <ul className="job-list">
          {jobs.map((job) => (
            <li key={job.externalJobId} className="job-card">
              <div className="job-card__top">
                <div>
                  <h2>{job.title}</h2>
                  <p className="job-card__meta">
                    {job.company} — {job.location} {job.remote && "(Remote)"}
                  </p>
                </div>
                <span className={matchBadgeClass(job.matchScore)}>
                  {job.matchScore}% match
                </span>
              </div>
              <div className="job-card__actions">
                <a href={job.url} target="_blank" rel="noreferrer">
                  View listing
                </a>
                <button type="button" onClick={() => handleUnsave(job.externalJobId)}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
