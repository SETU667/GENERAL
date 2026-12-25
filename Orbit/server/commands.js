import { randomUUID as uid } from "node:crypto";
export function fail(message = "Permission denied") {
  throw Object.assign(new Error(message), { public: message });
}
export function str(x, n = 80) {
  if (typeof x !== "string" || !x.trim() || x.length > n)
    fail("Invalid or missing value");
  return x.trim();
}
const roomName = (x) => {
  const n = str(x, 40);
  if (/[.$\x00]/.test(n) || n in Object.prototype) fail("Choose another name");
  return n;
};
export async function command(db, u, op, p) {
  const users = db.collection("users"),
    rooms = db.collection("rooms"),
    posts = db.collection("posts"),
    files = db.collection("files"),
    presence = db.collection("presence"),
    signals = db.collection("signals");
  const me = await users.findOne({ _id: u });
  if (!me) fail();
  const rid = p.room ? str(p.room) : "",
    ch = p.channel ? str(p.channel) : "";
  const newRoom = (name) => ({
    _id: uid(),
    owner: u,
    name,
    admins: [],
    banned: [],
    members: [u],
    channels: ["general", "ideas", "showcase"],
    voice: ["Lounge", "Focus room"],
    dm: false,
    latest: {},
  });
  if (op === "sync") {
    const list = await rooms.find({ members: u }).toArray();
    const ids = [
      ...new Set([
        u,
        ...me.requests,
        ...me.blocked,
        ...me.friends,
        ...list.flatMap((r) => r.members),
      ]),
    ];
    const people = await users
      .find(
        { _id: { $in: ids } },
        { projection: { name: 1, status: 1, face: 1, bio: 1 } },
      )
      .toArray();
    const history = list.some((r) => r._id === rid && r.channels.includes(ch))
      ? await posts
          .find({ room: rid, channel: ch })
          .sort({ at: -1 })
          .limit(80)
          .toArray()
      : [];
    return {
      rooms: list.map((r) => ({
        ...r,
        id: r._id,
        banned: r.owner === u ? r.banned : [],
      })),
      people: people.map((x) => ({
        ...x,
        id: x._id,
        ...(x._id === u
          ? { friends: me.friends, blocked: me.blocked, requests: me.requests }
          : {}),
      })),
      posts: history.reverse(),
    };
  }
  if (op === "profile") {
    await users.updateOne(
      { _id: u },
      {
        $set: {
          name: str(p.name, 32),
          bio: String(p.bio || "").slice(0, 160),
          face: String(p.face || "").slice(0, 60),
          status: ["Away", "Busy", "Invisible"].includes(p.status)
            ? p.status
            : "Online",
        },
      },
    );
    return {};
  }
  if (op === "create") {
    const r = newRoom(str(p.name, 45));
    await rooms.insertOne({ ...r, code: uid() });
    return { id: r._id };
  }
  if (op === "join") {
    const r = await rooms.findOneAndUpdate(
      { code: str(p.code), dm: false, banned: { $ne: u } },
      { $addToSet: { members: u } },
    );
    if (!r) fail("Invalid or expired invitation");
    return { id: r._id };
  }
  if (
    [
      "dm",
      "friend",
      "accept",
      "decline",
      "remove",
      "block",
      "unblock",
    ].includes(op)
  ) {
    const v = str(p.user),
      other = await users.findOne({ _id: v });
    if (!other || v === u) fail("Unknown member");
    if (
      ["friend", "accept", "dm"].includes(op) &&
      (me.blocked.includes(v) || other.blocked.includes(u))
    )
      fail("Contact unavailable");
    if (op === "dm") {
      if (
        !me.friends.includes(v) &&
        !(await rooms.findOne({ members: { $all: [u, v] } }))
      )
        fail("Add this user as a friend first.");
      const id = [u, v].sort().join("_");
      await rooms.updateOne(
        { _id: id },
        {
          $setOnInsert: {
            ...newRoom("Direct"),
            _id: id,
            owner: "",
            dm: true,
            members: [u, v],
            channels: ["chat"],
            voice: ["Call"],
          },
        },
        { upsert: true },
      );
      return { id };
    }
    if (op === "friend") {
      if (me.friends.includes(v)) fail("Already friends");
      await users.updateOne({ _id: v }, { $addToSet: { requests: u } });
    } else if (op === "accept") {
      if (!me.requests.includes(v)) fail();
      await users.updateOne(
        { _id: u },
        { $pull: { requests: v }, $addToSet: { friends: v } },
      );
      await users.updateOne(
        { _id: v },
        { $pull: { requests: u }, $addToSet: { friends: u } },
      );
    } else if (op === "decline")
      await users.updateOne({ _id: u }, { $pull: { requests: v } });
    else if (op === "unblock")
      await users.updateOne({ _id: u }, { $pull: { blocked: v } });
    else {
      await users.updateOne(
        { _id: u },
        {
          $pull: { requests: v, friends: v },
          ...(op === "block" ? { $addToSet: { blocked: v } } : {}),
        },
      );
      await users.updateOne({ _id: v }, { $pull: { requests: u, friends: u } });
    }
    return {};
  }
  const r = await rooms.findOne({ _id: rid, members: u });
  if (!r) fail("Room unavailable");
  const owner = r.owner === u,
    admin = owner || r.admins.includes(u);
  const update = (a) => rooms.updateOne({ _id: rid }, a);
  if (
    r.dm &&
    (me.blocked.includes(r.members.find((x) => x !== u)) ||
      (await users.findOne({ _id: { $in: r.members }, blocked: u })))
  )
    fail("Contact blocked");
  if (op === "pulse" || op === "signal" || op === "offline") {
    const key = str(p.key),
      now = Date.now();
    if (op === "offline") {
      await presence.deleteOne({ _id: key, user: u });
      return {};
    }
    if (op === "pulse") {
      const meta = {
        key,
        user: u,
        room: rid,
        voice: r.voice.includes(p.voice) ? p.voice : "",
        mute: !!p.mute,
        typing: r.channels.includes(p.typing) ? p.typing : "",
        stamp: now,
        expires: new Date(now + 18000),
      };
      await presence.updateOne(
        { _id: key, user: u },
        { $set: meta },
        { upsert: true },
      );
      const [members, events] = await Promise.all([
        presence
          .find({
            room: rid,
            user: { $in: r.members },
            expires: { $gt: new Date() },
          })
          .toArray(),
        meta.voice
          ? signals
              .find({
                room: rid,
                to: key,
                voice: meta.voice,
                expires: { $gt: new Date() },
              })
              .sort({ _id: 1 })
              .limit(150)
              .toArray()
          : [],
      ]);
      return { members, events };
    }
    const to = str(p.to),
      from = await presence.findOne({
        _id: key,
        user: u,
        room: rid,
        expires: { $gt: new Date() },
      });
    if (
      !from?.voice ||
      !(await presence.findOne({
        _id: to,
        room: rid,
        voice: from.voice,
        expires: { $gt: new Date() },
      })) ||
      JSON.stringify(p).length > 64000
    )
      fail();
    await signals.insertOne({
      room: rid,
      voice: from.voice,
      from: key,
      to,
      sdp: p.sdp,
      ice: p.ice,
      expires: new Date(now + 15000),
    });
    return {};
  }
  if (op === "leave" && !owner && !r.dm) {
    await update({ $pull: { members: u, admins: u } });
    return {};
  }
  if (owner && op === "destroy") {
    await rooms.deleteOne({ _id: rid });
    await posts.deleteMany({ room: rid });
    await files.deleteMany({ room: rid });
    return {};
  }
  if (owner && ["ban", "unban", "kick", "demote", "promote"].includes(op)) {
    const v = str(p.user);
    if (v === u || (!r.members.includes(v) && op !== "unban")) fail();
    if (op === "unban") await update({ $pull: { banned: v } });
    else if (op === "promote") await update({ $addToSet: { admins: v } });
    else
      await update({
        $pull: { admins: v, ...(op !== "demote" ? { members: v } : {}) },
        ...(op === "ban" ? { $addToSet: { banned: v } } : {}),
      });
    return {};
  }
  if (admin && ["rotate", "rename", "voice", "channel", "drop"].includes(op)) {
    if (op === "rotate") await update({ $set: { code: uid() } });
    else if (op === "rename") await update({ $set: { name: str(p.name, 45) } });
    else {
      const n = roomName(p.name);
      if (op === "drop") {
        const ok = await rooms.updateOne(
          {
            _id: rid,
            ...(r.channels.includes(n)
              ? { "channels.1": { $exists: true } }
              : {}),
          },
          { $pull: { channels: n, voice: n }, $unset: { ["latest." + n]: 1 } },
        );
        if (!ok.matchedCount) fail("Keep at least one text channel");
        await posts.deleteMany({ room: rid, channel: n });
        await files.deleteMany({ room: rid, channel: n });
      } else {
        if ([...r.channels, ...r.voice].includes(n)) fail("Name in use");
        await update({
          $addToSet: { [op === "channel" ? "channels" : "voice"]: n },
        });
      }
    }
    return {};
  }
  if (!r.channels.includes(ch)) fail("Channel unavailable");
  const context = { room: rid, channel: ch };
  if (op === "history")
    return (
      await posts
        .find({ ...context, at: { $lt: str(p.before) } })
        .sort({ at: -1 })
        .limit(80)
        .toArray()
    ).reverse();
  if (op === "send") {
    const id = uid(),
      at = new Date().toISOString(),
      m = {
        _id: id,
        id,
        at,
        ...context,
        author: u,
        body: p.body ? str(p.body, 4000) : "",
        reactions: {},
      };
    if (!m.body && !p.file) fail("Empty message");
    if (p.reply) {
      if (!(await posts.findOne({ ...context, _id: str(p.reply) })))
        fail("Reply unavailable");
      m.reply = p.reply;
    }
    if (p.poll) {
      if (!Array.isArray(p.poll) || p.poll.length < 2 || p.poll.length > 6)
        fail("Invalid poll");
      m.poll = p.poll.map((x) => str(x, 160));
    }
    if (p.file) {
      const match = /^data:([^;,]*)(?:;[^,]*)?;base64,(.*)$/.exec(
        str(p.file, 2900000),
      );
      if (!match) fail("Invalid upload");
      const mime =
        /^(image\/(png|jpeg|gif|webp)|audio\/(webm|ogg|mpeg|mp4|wav))$/.test(
          match[1],
        )
          ? match[1]
          : "application/octet-stream";
      const bytes = Buffer.from(match[2], "base64");
      if (bytes.length > 2097152) fail("2 MB limit");
      m.filename = str(p.filename, 150);
      m.file = uid();
      await files.insertOne({ _id: m.file, ...context, mime, bytes });
    }
    await posts.insertOne(m);
    await update({ $max: { ["latest." + ch]: at } });
    return { sent: true };
  }
  const q = { ...context, _id: str(p.id) },
    m = await posts.findOne(q);
  if (!m) fail("Message unavailable");
  if (op === "delete" && (admin || m.author === u)) {
    await posts.deleteOne(q);
    if (m.file) await files.deleteOne({ _id: m.file });
  } else if (op === "edit" && m.author === u)
    await posts.updateOne(q, {
      $set: { body: str(p.body, 4000), edited: true },
    });
  else if (op === "pin" && (admin || r.dm))
    await posts.updateOne(q, [{ $set: { pinned: { $not: ["$pinned"] } } }]);
  else if (op === "react") {
    const e = roomName(p.emoji),
      k = "reactions." + e;
    await posts.updateOne(q, {
      [m.reactions[e]?.includes(u) ? "$pull" : "$addToSet"]: { [k]: u },
    });
  } else fail();
  return {};
}
