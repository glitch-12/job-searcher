import { Router } from "express";
import { z } from "zod";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";
import { prisma } from "../lib/prisma";
import { buildSearchCacheKey, cacheGet, cacheSet } from "../lib/cache";
import { jsearchProvider } from "../jobs/jsearchProvider";
import { mockJobsProvider } from "../jobs/mockProvider";
import { JobListing } from "@job-matcher/shared";
import { JobsProvider, rankJobs } from "../jobs/provider";

const router = Router();

const jobsProvider: JobsProvider = process.env.RAPIDAPI_KEY
  ? jsearchProvider
  : mockJobsProvider;

const searchQuerySchema = z
  .object({
    location: z.string().optional(),
    remoteOnly: z.enum(["true", "false"]).optional(),
  })
  .transform(({ location, remoteOnly }) => ({
    location,
    remoteOnly: remoteOnly === undefined ? undefined : remoteOnly === "true",
  }));

router.get(
  "/search",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { skills: true },
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const skills = user.skills.map((skill) => skill.name);
    const cacheKey = buildSearchCacheKey(parsed.data, skills);

    let jobs: JobListing[] | null = await cacheGet<JobListing[]>(cacheKey);
    if (!jobs) {
      let rawJobs;
      try {
        rawJobs = await jobsProvider.search({ ...parsed.data, skills });
      } catch {
        res.status(502).json({ error: "Job search provider is currently unavailable" });
        return;
      }
      jobs = rankJobs(rawJobs, skills);
      await cacheSet(cacheKey, jobs);
    }

    await prisma.savedSearch.create({
      data: { userId: user.id, filters: parsed.data },
    });

    res.status(200).json({ jobs });
  }),
);

const jobListingSchema = z.object({
  title: z.string(),
  company: z.string(),
  location: z.string(),
  remote: z.boolean(),
  description: z.string(),
  url: z.string(),
  matchScore: z.number(),
});

router.get(
  "/saved",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const savedJobs = await prisma.savedJob.findMany({
      where: { userId: req.userId },
      orderBy: { savedAt: "desc" },
    });

    res.status(200).json({
      jobs: savedJobs.map((saved) => ({
        externalJobId: saved.externalJobId,
        ...(saved.jobSnapshot as z.infer<typeof jobListingSchema>),
        savedAt: saved.savedAt.toISOString(),
      })),
    });
  }),
);

router.post(
  "/:externalJobId/save",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = jobListingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const userId = req.userId as string;
    const { externalJobId } = req.params;

    const saved = await prisma.savedJob.upsert({
      where: { userId_externalJobId: { userId, externalJobId } },
      update: { jobSnapshot: parsed.data },
      create: { userId, externalJobId, jobSnapshot: parsed.data },
    });

    res.status(200).json({
      externalJobId: saved.externalJobId,
      ...parsed.data,
      savedAt: saved.savedAt.toISOString(),
    });
  }),
);

router.delete(
  "/:externalJobId/save",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const userId = req.userId as string;
    const { externalJobId } = req.params;

    await prisma.savedJob.deleteMany({ where: { userId, externalJobId } });

    res.status(204).send();
  }),
);

export default router;
