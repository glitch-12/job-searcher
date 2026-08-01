import type { JobsProvider, RawJobListing } from "./provider";

const JSEARCH_HOST = "jsearch.p.rapidapi.com";

interface JSearchJob {
  job_id: string;
  job_title: string;
  employer_name: string | null;
  job_city: string | null;
  job_state: string | null;
  job_country: string | null;
  job_is_remote: boolean;
  job_description: string;
  job_apply_link: string | null;
  job_google_link: string | null;
}

interface JSearchResponse {
  status: string;
  data: { jobs: JSearchJob[] };
}

function buildQuery(params: { skills: string[]; location?: string; remoteOnly?: boolean }) {
  // JSearch's query matches close to literally — combining more than ~2 skill
  // terms reliably returns zero results, so keep this to the single most
  // prominent skill and let scoreJob's free-text match handle the rest.
  const terms = params.skills.length > 0 ? params.skills[0] : "developer";
  const parts = [`${terms} jobs`];
  if (params.location) parts.push(`in ${params.location}`);
  if (params.remoteOnly) parts.push("remote");
  return parts.join(" ");
}

function describeLocation(job: JSearchJob): string {
  if (job.job_is_remote && !job.job_city) return "Remote";
  return [job.job_city, job.job_state, job.job_country].filter(Boolean).join(", ") || "Unspecified";
}

function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength).trim()}…` : text;
}

export const jsearchProvider: JobsProvider = {
  async search(params): Promise<RawJobListing[]> {
    const apiKey = process.env.RAPIDAPI_KEY;
    if (!apiKey) {
      throw new Error("RAPIDAPI_KEY is not set");
    }

    const query = new URLSearchParams({
      query: buildQuery(params),
      num_pages: "1",
      country: "us",
      date_posted: "all",
    });

    const res = await fetch(`https://${JSEARCH_HOST}/search-v2?${query.toString()}`, {
      headers: {
        "x-rapidapi-host": JSEARCH_HOST,
        "x-rapidapi-key": apiKey,
      },
    });

    if (!res.ok) {
      throw new Error(`JSearch request failed with status ${res.status}`);
    }

    const body = (await res.json()) as JSearchResponse;

    return body.data.jobs.map((job) => ({
      externalJobId: job.job_id,
      title: job.job_title,
      company: job.employer_name ?? "Unknown company",
      location: describeLocation(job),
      remote: job.job_is_remote,
      description: truncate(job.job_description, 400),
      url: job.job_apply_link ?? job.job_google_link ?? "",
      skillsText: `${job.job_title} ${job.job_description}`,
    }));
  },
};
