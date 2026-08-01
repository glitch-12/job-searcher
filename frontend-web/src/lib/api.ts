import type {
  AuthCredentials,
  AuthTokens,
  JobListing,
  JobSearchFilters,
  SavedJobListing,
  SearchHistoryEntry,
  UpdateSkillsRequest,
  UserProfile,
} from "@job-matcher/shared";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.error ?? res.statusText, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export const api = {
  signup: (credentials: AuthCredentials) =>
    request<AuthTokens>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  login: (credentials: AuthCredentials) =>
    request<AuthTokens>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  me: (accessToken: string) =>
    request<UserProfile>("/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),

  updateSkills: (accessToken: string, update: UpdateSkillsRequest) =>
    request<UserProfile>("/me/skills", {
      method: "PUT",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(update),
    }),

  searchJobs: async (accessToken: string, filters: JobSearchFilters) => {
    const params = new URLSearchParams();
    if (filters.location) params.set("location", filters.location);
    if (filters.remoteOnly) params.set("remoteOnly", "true");

    const { jobs } = await request<{ jobs: JobListing[] }>(
      `/jobs/search?${params.toString()}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    return jobs;
  },

  saveJob: (accessToken: string, job: JobListing) =>
    request<SavedJobListing>(`/jobs/${encodeURIComponent(job.externalJobId)}/save`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(job),
    }),

  unsaveJob: (accessToken: string, externalJobId: string) =>
    request<void>(`/jobs/${encodeURIComponent(externalJobId)}/save`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    }),

  savedJobs: async (accessToken: string) => {
    const { jobs } = await request<{ jobs: SavedJobListing[] }>("/jobs/saved", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return jobs;
  },

  searchHistory: async (accessToken: string) => {
    const { searches } = await request<{ searches: SearchHistoryEntry[] }>(
      "/searches",
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    return searches;
  },
};

export { ApiError };
