import { app } from "./app";
import { env } from "./config/env";
import { redis } from "./config/redis";
import { logger } from "./config/logger";
import { startQueueWorker } from "./modules/queue/queue.worker";
import { prisma } from "./config/prisma";

const start = async () => {
  await redis.connect();

  const server = app.listen(env.PORT, () => {
    logger.info(`API running on port ${env.PORT}`);
  });

  startQueueWorker();

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("Shutting down server");
    server.close(async () => {
      if (redis.isOpen) {
        await redis.quit();
      }
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

start().catch((err) => {
  logger.error(err, "Failed to start server");
  process.exit(1);
});
