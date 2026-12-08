import { env } from "./config/env.js";
import { createApp } from "./app.js";
import { prisma } from "./lib/prisma.js";
import { storage } from "./lib/storage.js";

await storage.init();

const server = createApp().listen(env.port, () => {
  console.log(`API ouvindo em http://localhost:${env.port} (fotos: ${storage.name})`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
