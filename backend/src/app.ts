import cors from "cors";
import express, { Express } from "express";
import authRouter from "./routes/auth";
import healthRouter from "./routes/health";
import jobsRouter from "./routes/jobs";
import meRouter from "./routes/me";
import searchesRouter from "./routes/searches";
import { mountDocs } from "./docs";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { apiLimiter, authLimiter } from "./middleware/rateLimit";

export function createApp(): Express {
  const app = express();

  const corsOrigin = process.env.CORS_ORIGIN;
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json());
  app.use(apiLimiter);

  mountDocs(app);

  app.use("/health", healthRouter);
  app.use("/auth", authLimiter, authRouter);
  app.use("/me", meRouter);
  app.use("/jobs", jobsRouter);
  app.use("/searches", searchesRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
