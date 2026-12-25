import { MongoClient } from "mongodb";
import { OAuth2Client } from "google-auth-library";
import bcrypt from "bcryptjs";
import { randomUUID as uid, randomBytes, createHash } from "node:crypto";
import { command, fail, str } from "../server/commands.js";
let pending;
async function connect() {
  const client = await new MongoClient(process.env.MONGODB_URI, {
    maxPoolSize: 6,
    serverSelectionTimeoutMS: 6500,
  }).connect();
  const db = client.db("orbit_chat");
  await Promise.all([
    ...["sessions", "signals", "presence", "limits"].map((n) =>
      db.collection(n).createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    ),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("rooms").createIndex({ members: 1 }),
    db
      .collection("rooms")
      .createIndex({ code: 1 }, { sparse: true, unique: true }),
    db.collection("posts").createIndex({ room: 1, channel: 1, at: -1 }),
    db.collection("signals").createIndex({ room: 1, to: 1 }),
  ]);
  return db;
}
const hash = (s) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("hex");
const newUser = (email, name) => ({
  _id: uid(),
  email,
  name: name.slice(0, 32),
  face: uid(),
  status: "Online",
  bio: "",
  friends: [],
  requests: [],
  blocked: [],
});
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const json = (v, status = 200) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(v));
  };
  const secure =
    !!process.env.VERCEL || req.headers["x-forwarded-proto"] === "https";
  const origin =
    process.env.APP_ORIGIN?.replace(/\/$/, "") ||
    (secure ? "https://" : "http://") + req.headers.host;
  const url = new URL(req.url, origin);
  const query = (k) => url.searchParams.get(k) || "";
  const cookies = Object.fromEntries(
    (req.headers.cookie || "").split("; ").map((x) => x.split("=")),
  );
  const cookie = (name, value, age) =>
    res.setHeader(
      "Set-Cookie",
      name +
        "=" +
        value +
        "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
        age +
        (secure ? "; Secure" : ""),
    );
  const redirect = (to) => {
    res.statusCode = 302;
    res.setHeader("Location", to);
    res.end();
  };
  const configured = !!process.env.MONGODB_URI;
  const google = !!(
    configured &&
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET
  );
  try {
    const get = req.method === "GET";
    if (
      !get &&
      (req.method !== "POST" ||
        !req.headers["content-type"]?.startsWith("application/json") ||
        req.headers["sec-fetch-site"] === "cross-site" ||
        (req.headers.origin && req.headers.origin !== origin))
    )
      return json({ error: "Request origin rejected" }, 403);
    let body = req.body;
    if (!get && !body) {
      let raw = "";
      for await (const part of req) {
        raw += part;
        if (raw.length > 3200000) fail("Request too large");
      }
      body = JSON.parse(raw);
    }
    const op = get ? query("op") : body.op,
      p = body?.p || {};
    if (get && !["session", "google", "callback", "file"].includes(op))
      fail("POST required");
    if (!configured && op === "session") return json({ configured, google });
    if (!configured) fail("Set MONGODB_URI on the server.");
    const id = hash(cookies.orbit || "");
    if (op === "session" && !cookies.orbit) return json({ configured, google });
    const db = await (pending ??= connect().catch((e) => {
      pending = null;
      throw e;
    }));
    const sessions = db.collection("sessions"),
      users = db.collection("users");
    async function issue(user) {
      const t = token();
      await sessions.insertOne({
        _id: hash(t),
        user,
        expires: new Date(Date.now() + 604800000),
      });
      cookie("orbit", t, 604800);
    }
    if (get && ["google", "callback"].includes(op)) {
      if (!google) fail("Configure Google OAuth first.");
      const client = new OAuth2Client(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        origin + "/api/orbit?op=callback",
      );
      if (op === "google") {
        const state = token();
        cookie("orbit_state", state, 600);
        return redirect(
          client.generateAuthUrl({
            scope: ["openid", "email", "profile"],
            state,
            prompt: "select_account",
          }),
        );
      }
      if (
        !query("state") ||
        cookies.orbit_state !== query("state") ||
        !query("code")
      )
        return redirect("/?error=oauth");
      const { tokens } = await client.getToken(query("code"));
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const info = ticket.getPayload();
      if (!info?.email_verified || !info.email)
        return redirect("/?error=google");
      const email = info.email.toLowerCase();
      const user = await users.findOneAndUpdate(
        { email },
        {
          $setOnInsert: {
            ...newUser(email, info.name || email.split("@")[0]),
            googleId: info.sub,
          },
        },
        { upsert: true, returnDocument: "after" },
      );
      if (user.googleId !== info.sub) return redirect("/?error=password");
      await issue(user._id);
      return redirect("/");
    }
    if (["login", "register"].includes(op)) {
      const email = str(p.email, 250).toLowerCase();
      if (
        !/^\S+@\S+\.\S+$/.test(email) ||
        typeof p.password !== "string" ||
        p.password.length < 8 ||
        Buffer.byteLength(p.password) > 72
      )
        fail("Enter a valid email and a password of 8–72 bytes.");
      const key = hash(
        (req.headers["x-vercel-forwarded-for"] ||
          req.socket?.remoteAddress ||
          "local") +
          ":" +
          Math.floor(Date.now() / 60000),
      );
      const rate = await db
        .collection("limits")
        .findOneAndUpdate(
          { _id: key },
          {
            $inc: { count: 1 },
            $set: { expires: new Date(Date.now() + 120000) },
          },
          { upsert: true, returnDocument: "after" },
        );
      if (rate.count > 20) fail("Too many attempts. Wait a minute.");
      let u = await users.findOne({ email });
      if (op === "register") {
        if (u) fail("Account exists. Use the original sign-in method.");
        u = {
          ...newUser(email, email.split("@")[0]),
          password: await bcrypt.hash(p.password, 12),
        };
        await users.insertOne(u);
      } else if (
        !u?.password ||
        !(await bcrypt.compare(p.password, u.password))
      )
        fail("Incorrect email, password or sign-in method.");
      await issue(u._id);
      return json({ id: u._id });
    }
    const session = await sessions.findOne({
      _id: id,
      expires: { $gt: new Date() },
    });
    if (op === "session")
      return json({ configured, google, id: session?.user });
    if (op === "logout") {
      await sessions.deleteOne({ _id: id });
      cookie("orbit", "", 0);
      return json({});
    }
    if (!session) return json({ error: "Sign in again." }, 401);
    if (op === "file") {
      const file = await db.collection("files").findOne({ _id: query("id") });
      if (
        !file ||
        !(await db
          .collection("rooms")
          .findOne({ _id: file.room, members: session.user }))
      )
        fail("Attachment unavailable");
      res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
      res.setHeader("Content-Type", file.mime);
      res.setHeader(
        "Content-Disposition",
        file.mime === "application/octet-stream" ? "attachment" : "inline",
      );
      return res.end(Buffer.from(file.bytes.buffer));
    }
    return json(await command(db, session.user, op, p));
  } catch (e) {
    if (query("op") === "callback") return redirect("/?error=oauth");
    if (!e.public) console.error("Orbit API", e.name, e.code);
    return json(
      {
        error:
          e.public ||
          "Database or login unavailable. Check Atlas access and server configuration.",
      },
      e.public ? 400 : 503,
    );
  }
}
