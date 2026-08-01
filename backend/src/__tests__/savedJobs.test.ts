import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

const credentials = { email: "saved-jobs-test@example.com", password: "correct-horse" };

const sampleJob = {
  title: "React Native Engineer",
  company: "Northwind Mobile",
  location: "Remote",
  remote: true,
  description: "Build mobile features.",
  url: "https://example.com/jobs/mock-1",
  matchScore: 100,
};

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
});

describe("POST /jobs/:externalJobId/save and GET /jobs/saved", () => {
  it("saves a job and it shows up in the saved list", async () => {
    const token = await signupAndGetToken();

    const saveRes = await request(app)
      .post("/jobs/mock-1/save")
      .set("Authorization", `Bearer ${token}`)
      .send(sampleJob);

    expect(saveRes.status).toBe(200);
    expect(saveRes.body.externalJobId).toBe("mock-1");

    const listRes = await request(app)
      .get("/jobs/saved")
      .set("Authorization", `Bearer ${token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.jobs).toHaveLength(1);
    expect(listRes.body.jobs[0].title).toBe("React Native Engineer");
  });

  it("is idempotent: saving the same job twice does not duplicate it", async () => {
    const token = await signupAndGetToken();

    await request(app)
      .post("/jobs/mock-1/save")
      .set("Authorization", `Bearer ${token}`)
      .send(sampleJob);
    await request(app)
      .post("/jobs/mock-1/save")
      .set("Authorization", `Bearer ${token}`)
      .send(sampleJob);

    const listRes = await request(app)
      .get("/jobs/saved")
      .set("Authorization", `Bearer ${token}`);

    expect(listRes.body.jobs).toHaveLength(1);
  });

  it("requires auth", async () => {
    const res = await request(app).post("/jobs/mock-1/save").send(sampleJob);
    expect(res.status).toBe(401);
  });
});

describe("DELETE /jobs/:externalJobId/save", () => {
  it("removes a saved job", async () => {
    const token = await signupAndGetToken();
    await request(app)
      .post("/jobs/mock-1/save")
      .set("Authorization", `Bearer ${token}`)
      .send(sampleJob);

    const deleteRes = await request(app)
      .delete("/jobs/mock-1/save")
      .set("Authorization", `Bearer ${token}`);

    expect(deleteRes.status).toBe(204);

    const listRes = await request(app)
      .get("/jobs/saved")
      .set("Authorization", `Bearer ${token}`);

    expect(listRes.body.jobs).toHaveLength(0);
  });
});
