import { MongoMemoryServer } from "mongodb-memory-server-core";
import { createServer } from "vite";
const mongo = await MongoMemoryServer.create({
  instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
  binary: { version: "7.0.24" },
});
const app = await createServer({
  server: { host: "127.0.0.1", port: 3710, strictPort: true },
});
process.env.MONGODB_URI = mongo.getUri();
process.env.GOOGLE_CLIENT_ID = "test.apps.googleusercontent.com";
process.env.GOOGLE_CLIENT_SECRET = "fixture";
process.env.APP_ORIGIN = "http://127.0.0.1:3710";
await app.listen();
console.log("Test database ready");
process.on("SIGTERM", async () => {
  await app.close();
  await mongo.stop();
  process.exit(0);
});
