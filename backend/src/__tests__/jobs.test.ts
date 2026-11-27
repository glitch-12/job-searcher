import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";
import { closeCache } from "../lib/cache";

const app = createApp();

const credentials = { email: "jobs-test@example.com", password: "correct-horse" };

async function signupAndGetToken() {
  const res = await request(app).post("/auth/signup").send(credentials);
  return res.body.accessToken as string;
}

beforeEach(async () => {
  await prisma.user.deleteMany({ where: { email: credentials.email } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: credentials.email } });
  await prisma.$disconnect();
  await closeCache();
});

describe("GET /jobs/search", () => {
  it("requires auth", async () => {
    const res = await request(app).get("/jobs/search");
    expect(res.status).toBe(401);
  });

  it("ranks jobs against the user's saved skills", async () => {
    const token = await signupAndGetToken();
    await request(app)
      .put("/me/skills")
      .set("Authorization", `Bearer ${token}`)
      .send({
        skills: ["React Native", "TypeScript", "Mobile"],
        experienceLevel: "mid",
        yearsExperience: 2,
      });

    const res = await request(app)
      .get("/jobs/search")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.jobs.length).toBeGreaterThan(0);
    expect(res.body.jobs[0].title).toBe("React Native Engineer");
    expect(res.body.jobs[0].matchScore).toBe(100);
    const scores = res.body.jobs.map((job: { matchScore: number }) => job.matchScore);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("filters by remoteOnly", async () => {
    const token = await signupAndGetToken();

    const res = await request(app)
      .get("/jobs/search")
      .query({ remoteOnly: "true" })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.jobs.every((job: { remote: boolean }) => job.remote)).toBe(true);
  });

  it("filters by location", async () => {
    const token = await signupAndGetToken();

    const res = await request(app)
      .get("/jobs/search")
      .query({ location: "Mumbai" })
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(
      res.body.jobs.every((job: { location: string }) =>
        job.location.toLowerCase().includes("mumbai"),
      ),
    ).toBe(true);
  });
});
