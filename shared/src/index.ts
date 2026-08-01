export type ExperienceLevel = "entry" | "mid" | "senior" | "lead";

export interface AuthUser {
  id: string;
  email: string;
  experienceLevel: ExperienceLevel;
  yearsExperience: number;
}

// Returned by GET /me and PUT /me/skills.
export interface UserProfile extends AuthUser {
  skills: string[];
}

export interface UpdateSkillsRequest {
  skills: string[];
  experienceLevel: ExperienceLevel;
  yearsExperience: number;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JobListing {
  externalJobId: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  description: string;
  url: string;
  matchScore: number;
}

export interface JobSearchFilters {
  location?: string;
  remoteOnly?: boolean;
}

export interface SavedJobListing extends JobListing {
  savedAt: string;
}

export interface SearchHistoryEntry {
  id: string;
  filters: JobSearchFilters;
  createdAt: string;
}
