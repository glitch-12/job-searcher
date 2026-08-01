import type { JobsProvider, RawJobListing } from "./provider";

// Stand-in for the real JSearch (RapidAPI) integration — see jsearchProvider.ts.
// Used automatically whenever RAPIDAPI_KEY isn't set (local dev without a key, and tests).
const MOCK_JOBS: RawJobListing[] = [
  {
    externalJobId: "mock-1",
    title: "React Native Engineer",
    company: "Northwind Mobile",
    location: "Remote",
    remote: true,
    description: "Build and ship cross-platform mobile features in React Native.",
    url: "https://example.com/jobs/mock-1",
    skillsText: "React Native TypeScript Mobile",
  },
  {
    externalJobId: "mock-2",
    title: "Frontend Engineer, Accessibility",
    company: "Aperture Labs",
    location: "Bengaluru, IN",
    remote: false,
    description: "Own WCAG AA compliance across our design system components.",
    url: "https://example.com/jobs/mock-2",
    skillsText: "React TypeScript WCAG Accessibility",
  },
  {
    externalJobId: "mock-3",
    title: "Backend Engineer, Node.js",
    company: "Ledgerly",
    location: "Remote",
    remote: true,
    description: "Design and operate REST APIs on Node.js and PostgreSQL.",
    url: "https://example.com/jobs/mock-3",
    skillsText: "Node.js TypeScript PostgreSQL",
  },
  {
    externalJobId: "mock-4",
    title: "Security Engineer",
    company: "Vantage Point",
    location: "Mumbai, IN",
    remote: false,
    description: "Remediate SAST findings and lead penetration test fixes.",
    url: "https://example.com/jobs/mock-4",
    skillsText: "Penetration Testing SAST Security",
  },
  {
    externalJobId: "mock-5",
    title: "Full-Stack Engineer",
    company: "Greenhouse Data",
    location: "Remote",
    remote: true,
    description: "Ship features across a React frontend and Python backend.",
    url: "https://example.com/jobs/mock-5",
    skillsText: "Python React SQL",
  },
  {
    externalJobId: "mock-6",
    title: "Machine Learning Engineer",
    company: "Signal & Noise",
    location: "Pune, IN",
    remote: false,
    description: "Build NLP classification pipelines from prototype to production.",
    url: "https://example.com/jobs/mock-6",
    skillsText: "Python Scikit-learn NumPy",
  },
];

export const mockJobsProvider: JobsProvider = {
  async search(params) {
    return MOCK_JOBS.filter((job) => {
      if (params.remoteOnly && !job.remote) return false;
      if (
        params.location &&
        !job.location.toLowerCase().includes(params.location.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  },
};
