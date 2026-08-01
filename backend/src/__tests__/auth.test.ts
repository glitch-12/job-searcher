import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

const credentials = { email: "auth-test@example.com", password: "correct-horse" };

beforeEach(async () => {
  await prisma.user.deleteMany({ where: { email: credentials.email } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: credentials.email } });
  await prisma.$disconnect();
});

describe("POST /auth/signup", () => {
  it("creates a user and returns tokens", async () => {
    const res = await request(app).post("/auth/signup").send(credentials);

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken).toEqual(expect.any(String));
  });

  it("rejects a duplicate email", async () => {
    await request(app).post("/auth/signup").send(credentials);
    const res = await request(app).post("/auth/signup").send(credentials);

    expect(res.status).toBe(409);
  });

  it("rejects an invalid payload", async () => {
    const res = await request(app)
      .post("/auth/signup")
      .send({ email: "not-an-email", password: "short" });

    expect(res.status).toBe(400);
  });
});

describe("POST /auth/login", () => {
  beforeEach(async () => {
    await request(app).post("/auth/signup").send(credentials);
  });

  it("logs in with correct credentials", async () => {
    const res = await request(app).post("/auth/login").send(credentials);

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
  });

  it("rejects an incorrect password", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ ...credentials, password: "wrong-password" });

    expect(res.status).toBe(401);
  });
});

describe("POST /auth/refresh and GET /me", () => {
  it("issues a new access token and it authenticates /me", async () => {
    const signup = await request(app).post("/auth/signup").send(credentials);
    const refreshRes = await request(app)
      .post("/auth/refresh")
      .send({ refreshToken: signup.body.refreshToken });

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toEqual(expect.any(String));

    const meRes = await request(app)
      .get("/me")
      .set("Authorization", `Bearer ${refreshRes.body.accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.email).toBe(credentials.email);
  });

  it("rejects /me without a token", async () => {
    const res = await request(app).get("/me");
    expect(res.status).toBe(401);
  });

  it("rejects an invalid refresh token", async () => {
    const res = await request(app)
      .post("/auth/refresh")
      .send({ refreshToken: "not-a-real-token" });

    expect(res.status).toBe(401);
  });
});
