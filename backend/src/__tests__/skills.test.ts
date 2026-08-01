import request from "supertest";
import { createApp } from "../app";
import { prisma } from "../lib/prisma";

const app = createApp();

const credentials = { email: "skills-test@example.com", password: "correct-horse" };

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

describe("PUT /me/skills", () => {
  it("saves skills and experience, and GET /me reflects them", async () => {
    const token = await signupAndGetToken();

    const putRes = await request(app)
      .put("/me/skills")
      .set("Authorization", `Bearer ${token}`)
      .send({ skills: ["TypeScript", "React"], experienceLevel: "mid", yearsExperience: 3 });

    expect(putRes.status).toBe(200);
    expect(putRes.body.skills.sort()).toEqual(["React", "TypeScript"]);
    expect(putRes.body.experienceLevel).toBe("mid");
    expect(putRes.body.yearsExperience).toBe(3);

    const getRes = await request(app)
      .get("/me")
      .set("Authorization", `Bearer ${token}`);

    expect(getRes.body.skills.sort()).toEqual(["React", "TypeScript"]);
  });

  it("replaces the skill list on a second call rather than appending", async () => {
    const token = await signupAndGetToken();

    await request(app)
      .put("/me/skills")
      .set("Authorization", `Bearer ${token}`)
      .send({ skills: ["TypeScript"], experienceLevel: "entry", yearsExperience: 0 });

    const secondRes = await request(app)
      .put("/me/skills")
      .set("Authorization", `Bearer ${token}`)
      .send({ skills: ["Python"], experienceLevel: "entry", yearsExperience: 0 });

    expect(secondRes.body.skills).toEqual(["Python"]);
  });

  it("rejects an invalid experience level", async () => {
    const token = await signupAndGetToken();

    const res = await request(app)
      .put("/me/skills")
      .set("Authorization", `Bearer ${token}`)
      .send({ skills: ["TypeScript"], experienceLevel: "expert", yearsExperience: 3 });

    expect(res.status).toBe(400);
  });

  it("requires auth", async () => {
    const res = await request(app)
      .put("/me/skills")
      .send({ skills: ["TypeScript"], experienceLevel: "mid", yearsExperience: 3 });

    expect(res.status).toBe(401);
  });
});
