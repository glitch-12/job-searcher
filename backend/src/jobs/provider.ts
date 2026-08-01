import type { JobListing, JobSearchFilters } from "@job-matcher/shared";

export interface RawJobListing {
  externalJobId: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  description: string;
  url: string;
  // Free-text blob (title + description, etc.) searched for skill matches.
  // Real job postings don't come with a structured skills list, so matching
  // is substring-based against this text rather than exact skill equality.
  skillsText: string;
}

export interface JobSearchParams extends JobSearchFilters {
  skills: string[];
}

export interface JobsProvider {
  search(params: JobSearchParams): Promise<RawJobListing[]>;
}

export function scoreJob(userSkills: string[], skillsText: string): number {
  if (userSkills.length === 0) return 0;

  const haystack = skillsText.toLowerCase();
  const matched = userSkills.filter((skill) =>
    haystack.includes(skill.toLowerCase()),
  ).length;

  return Math.round((matched / userSkills.length) * 100);
}

export function rankJobs(
  jobs: RawJobListing[],
  userSkills: string[],
): JobListing[] {
  return jobs
    .map(({ skillsText, ...job }) => ({
      ...job,
      matchScore: scoreJob(userSkills, skillsText),
    }))
    .sort((a, b) => b.matchScore - a.matchScore);
}
