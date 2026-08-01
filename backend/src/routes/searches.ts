import { Router } from "express";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";
import { prisma } from "../lib/prisma";

const router = Router();

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const searches = await prisma.savedSearch.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    res.status(200).json({
      searches: searches.map((search) => ({
        id: search.id,
        filters: search.filters,
        createdAt: search.createdAt.toISOString(),
      })),
    });
  }),
);

export default router;
