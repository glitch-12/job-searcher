import { useEffect, useState, type FormEvent } from "react";
import type { JobListing, JobSearchFilters, SearchHistoryEntry } from "@job-matcher/shared";
import { ApiError, api } from "../lib/api";
import { useAuthStore } from "../store/authStore";

function describeFilters(filters: JobSearchFilters): string {
  const parts: string[] = [];
  if (filters.location) parts.push(`location: ${filters.location}`);
  if (filters.remoteOnly) parts.push("remote only");
  return parts.length > 0 ? parts.join(", ") : "all jobs";
}

function matchBadgeClass(score: number): string {
  if (score >= 70) return "match-badge match-badge--high";
  if (score >= 40) return "match-badge match-badge--medium";
  return "match-badge match-badge--low";
}

export function SearchPage() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [location, setLocation] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [jobs, setJobs] = useState<JobListing[] | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    api
      .savedJobs(accessToken)
      .then((saved) => setSavedIds(new Set(saved.map((job) => job.externalJobId))))
      .catch(() => {});
    api.searchHistory(accessToken).then(setHistory).catch(() => {});
  }, [accessToken]);

  async function runSearch(filters: JobSearchFilters) {
    if (!accessToken) return;
    setLocation(filters.location ?? "");
    setRemoteOnly(filters.remoteOnly ?? false);
    setError(null);
    setLoading(true);
    try {
      const results = await api.searchJobs(accessToken, filters);
      setJobs(results);
      setHistory(await api.searchHistory(accessToken));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    runSearch({ location, remoteOnly });
  }

  async function toggleSave(job: JobListing) {
    if (!accessToken) return;
    try {
      if (savedIds.has(job.externalJobId)) {
        await api.unsaveJob(accessToken, job.externalJobId);
        setSavedIds((current) => {
          const next = new Set(current);
          next.delete(job.externalJobId);
          return next;
        });
      } else {
        await api.saveJob(accessToken, job);
        setSavedIds((current) => new Set(current).add(job.externalJobId));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save this job");
    }
  }

  return (
    <div className="page page--wide">
      <div className="page-header">
        <h1>Search jobs</h1>
        <p>Ranked against the skills saved on your profile.</p>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <div className="field-row">
          <label className="field">
            Location
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Bengaluru"
            />
          </label>
          <label className="field checkbox-field">
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => setRemoteOnly(e.target.checked)}
            />
            Remote only
          </label>
        </div>
        <button type="submit" disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      {jobs && jobs.length === 0 && <p className="empty-state">No jobs matched.</p>}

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
              <p className="job-card__description">{job.description}</p>
              <div className="job-card__actions">
                <a href={job.url} target="_blank" rel="noreferrer">
                  View listing
                </a>
                <button type="button" onClick={() => toggleSave(job)}>
                  {savedIds.has(job.externalJobId) ? "Saved" : "Save"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {history.length > 0 && (
        <div className="history">
          <h2>Recent searches</h2>
          <ul className="history-list">
            {history.map((entry) => (
              <li key={entry.id}>
                <button type="button" onClick={() => runSearch(entry.filters)}>
                  {describeFilters(entry.filters)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
