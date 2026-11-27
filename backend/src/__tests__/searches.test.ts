import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";
import { closeCache } from "../lib/cache";

const app = createApp();

const credentials = { email: "searches-test@example.com", password: "correct-horse" };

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

describe("GET /searches", () => {
  it("records each job search and lists them newest first", async () => {
    const token = await signupAndGetToken();

    await request(app)
      .get("/jobs/search")
      .query({ location: "Mumbai" })
      .set("Authorization", `Bearer ${token}`);
    await request(app)
      .get("/jobs/search")
      .query({ remoteOnly: "true" })
      .set("Authorization", `Bearer ${token}`);

    const res = await request(app)
      .get("/searches")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.searches).toHaveLength(2);
    expect(res.body.searches[0].filters).toEqual({ remoteOnly: true });
    expect(res.body.searches[1].filters).toEqual({ location: "Mumbai" });
  });

  it("requires auth", async () => {
    const res = await request(app).get("/searches");
    expect(res.status).toBe(401);
  });
});
