import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient } from "mongodb";
import { command } from "../server/commands.js";
import assert from "node:assert/strict";
const mongo = await MongoMemoryServer.create({
  instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
  binary: { version: "7.0.24" },
});
const client = await new MongoClient(mongo.getUri()).connect();
try {
  const db = client.db("tests");
  const [a, b, c] = Array.from({ length: 3 }, () => crypto.randomUUID());
  await db
    .collection("users")
    .insertMany(
      [a, b, c].map((_id) => ({ _id, friends: [], requests: [], blocked: [] })),
    );
  const run = (u, op, p = {}) => command(db, u, op, p);
  const { id: room } = await run(a, "create", { name: "Design" });
  const { code } = (await run(a, "sync")).rooms[0];
  const p = { room, channel: "general", body: "Test" };
  await assert.rejects(run(b, "send", p));
  await run(b, "join", { code });
  await run(a, "send", p);
  const { id } = (await run(b, "sync", p)).posts[0];
  await assert.rejects(run(b, "delete", { ...p, id }));
  await assert.rejects(run(b, "edit", { ...p, id, body: "spoof" }));
  await assert.rejects(run(b, "channel", { room, name: "new" }));
  await run(b, "react", { ...p, id, emoji: "🪐" });
  assert.deepEqual((await run(a, "sync", p)).posts[0].reactions["🪐"], [b]);
  await run(a, "promote", { room, user: b });
  await run(b, "pin", { ...p, id });
  await run(b, "channel", { room, name: "new" });
  await run(a, "friend", { user: b });
  await run(b, "accept", { user: a });
  const dm = (await run(a, "dm", { user: b })).id;
  assert.equal(
    (await run(c, "sync", { room: dm, channel: "chat" })).rooms.length,
    0,
  );
  await run(b, "block", { user: a });
  await assert.rejects(
    run(a, "send", { room: dm, channel: "chat", body: "blocked" }),
  );
  await run(a, "ban", { room, user: b });
  await assert.rejects(run(b, "join", { code }));
  await assert.rejects(run(b, "history", p));
  console.log(
    "Passed membership, roles, message access, reactions, friendship, block and ban tests",
  );
} finally {
  await client.close();
  await mongo.stop();
}
