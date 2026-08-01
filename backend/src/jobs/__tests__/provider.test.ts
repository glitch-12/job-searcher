import { rankJobs, scoreJob } from "../provider";
import type { RawJobListing } from "../provider";

describe("scoreJob", () => {
  it("scores a full skill match as 100", () => {
    expect(scoreJob(["TypeScript", "React"], "Build apps with TypeScript and React")).toBe(100);
  });

  it("scores a partial match proportionally", () => {
    expect(scoreJob(["TypeScript", "React"], "Build apps with TypeScript")).toBe(50);
  });

  it("scores no overlap as 0", () => {
    expect(scoreJob(["Python"], "Build apps with TypeScript and React")).toBe(0);
  });

  it("is case-insensitive", () => {
    expect(scoreJob(["typescript"], "Uses TypeScript daily")).toBe(100);
  });

  it("returns 0 when the user has no saved skills", () => {
    expect(scoreJob([], "Uses TypeScript daily")).toBe(0);
  });
});

describe("rankJobs", () => {
  const jobs: RawJobListing[] = [
    {
      externalJobId: "a",
      title: "A",
      company: "A Co",
      location: "Remote",
      remote: true,
      description: "",
      url: "https://example.com/a",
      skillsText: "Python",
    },
    {
      externalJobId: "b",
      title: "B",
      company: "B Co",
      location: "Remote",
      remote: true,
      description: "",
      url: "https://example.com/b",
      skillsText: "TypeScript React",
    },
  ];

  it("sorts jobs by descending match score", () => {
    const ranked = rankJobs(jobs, ["TypeScript", "React"]);

    expect(ranked.map((job) => job.externalJobId)).toEqual(["b", "a"]);
    expect(ranked[0].matchScore).toBe(100);
    expect(ranked[1].matchScore).toBe(0);
  });

  it("does not leak skillsText onto the returned listing", () => {
    const ranked = rankJobs(jobs, []);
    expect(ranked[0]).not.toHaveProperty("skillsText");
  });
});
