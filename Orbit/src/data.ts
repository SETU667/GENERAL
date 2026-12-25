export async function api(op: string, p: Record<string, unknown> = {}) {
  const r = await fetch("/api/orbit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, p }),
  });
  if (r.status === 401) window.dispatchEvent(new Event("expired"));
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Orbit unavailable");
  return data;
}
export type Person = {
  id: string;
  name: string;
  face: string;
  bio: string;
  status: string;
  friends: string[];
  requests: string[];
  blocked: string[];
};
export type Room = {
  latest?: Record<string, string>;
  id: string;
  name: string;
  owner: string;
  members: string[];
  admins: string[];
  banned: string[];
  channels: string[];
  voice: string[];
  code: string;
  dm: boolean;
};
export type Post = {
  id: string;
  author: string;
  room: string;
  channel: string;
  body: string;
  at: string;
  pinned?: boolean;
  reactions: Record<string, string[]>;
  edited?: boolean;
  file?: string;
  filename?: string;
  reply?: string;
  poll?: string[];
};
export type Data = { rooms: Room[]; people: Person[]; posts: Post[] };
export const uid = () => crypto.randomUUID();
export const empty: Data = { rooms: [], people: [], posts: [] };
export const make = (name: string, id: string, owner: string): Room => ({
  name,
  id,
  owner,
  members: [owner],
  admins: [],
  banned: [],
  channels: ["general", "ideas", "showcase"],
  voice: ["Lounge", "Focus room"],
  code: uid(),
  dm: false,
});
export function seed(): Data {
  const people = [
    "Alex Morgan",
    "Maya Chen",
    "Leo Park",
    "Zoe Kim",
    "Kai Rivera",
    "Nina Patel",
    "Eli Brooks",
    "Sam Lee",
    "Ava Miller",
    "Theo Cole",
  ].map((name, i) => ({
    name,
    id: String(i),
    status: [
      "Online",
      "Online",
      "Online",
      "Online",
      "Away",
      "Busy",
      "Online",
      "Offline",
      "Offline",
      "Offline",
    ][i],
    face: [
      "Alex",
      "Luna",
      "Leo",
      "Mila",
      "Kai",
      "Nina",
      "Eli",
      "Sam",
      "Ava",
      "Theo",
    ][i],
    bio:
      [
        "Building for the web",
        "Product designer",
        "Illustration & motion",
        "Front-end developer",
        "Creative coding",
        "Making things move",
        "Coffee & code",
      ][i] || "Pixel Club member",
    friends: i ? [] : ["1", "2", "3"],
    blocked: [],
    requests: [],
  }));
  const rooms = ["Pixel Club", "Night Arcade", "Dev Space", "Sound Lab"].map(
    (name, i) => ({
      ...make(name, "s" + i, "0"),
      members: people.map((x) => x.id),
      admins: ["1"],
      channels: i
        ? ["general", "links", "off-topic"]
        : [
            "general",
            "introductions",
            "design-talk",
            "showcase",
            "resources",
            "off-topic",
          ],
      voice: ["The Lounge", "Co-working", "Gaming"],
    }),
  );
  const posts: Post[] = [];
  function add(i: number, body: string, t: number, props: Partial<Post> = {}) {
    posts.push({
      id: uid(),
      author: String(i),
      body,
      room: "s0",
      channel: "general",
      at: new Date(Date.now() - t * 60000).toISOString(),
      reactions: {},
      ...props,
    });
  }
  add(1, "Morning, everyone! 👋 What’s everyone working on today?", 28, {
    pinned: true,
  });
  add(
    3,
    "Finishing up the new landing page. Finally got the animations right ✨",
    24,
  );
  add(
    2,
    "Just finished this landscape for the new wallpaper collection. Thoughts?",
    17,
    {
      file: "/horizon.svg",
      filename: "Afterglow.svg",
      reactions: {
        "🔥": ["0", "1", "3", "4", "5", "6"],
        "💜": ["1", "5", "6"],
        "👀": ["3", "4"],
      },
    },
  );
  add(1, "That glow is gorgeous! Can we use this for the server banner?", 9, {
    reply: posts[2].id,
  });
  add(4, "The colors are so good. I’d love a dark version of this too 🌙", 3);
  for (const r of rooms)
    for (const channel of r.channels)
      if (r.id !== "s0" || channel !== "general")
        add(
          1,
          "Welcome to **" +
            r.name +
            "**! This is our space for #" +
            channel +
            ".",
          90,
          { room: r.id, channel },
        );
  return { people, rooms, posts };
}
export function local(d: Data, op: string, p: any, u: string) {
  const r = d.rooms.find((x) => x.id === p.room)!,
    me = d.people.find((x) => x.id === u)!,
    m = d.posts.find((x) => x.id === p.id)!,
    v = p.user;
  const remove = (a: string[], x: string) => a.filter((y) => x !== y);
  const toggle = (a: string[], x: string) =>
    a.includes(x) ? remove(a, x) : [...a, x];
  if (op === "create") {
    const x = make(p.name, uid(), u);
    d.rooms.push(x);
    return x.id;
  }
  if (op === "join") {
    const x = d.rooms.find((y) => y.code === p.code);
    if (!x) throw Error("Demo invites work only within this browser.");
    if (!x.members.includes(u)) x.members.push(u);
    return x.id;
  }
  if (op === "dm") {
    const x = d.rooms.find(
      (y) => y.dm && y.members.includes(v) && y.members.includes(u),
    );
    if (x) return x.id;
    const y = {
      ...make("Direct", uid(), ""),
      members: [u, v],
      dm: true,
      channels: ["chat"],
      voice: ["Call"],
    };
    d.rooms.push(y);
    return y.id;
  }
  if (op === "profile")
    Object.assign(me, {
      name: p.name,
      bio: p.bio,
      face: p.face,
      status: p.status,
    });
  if (["friend", "accept"].includes(op)) {
    if (!d.people.some((x) => x.id === v) || v === u)
      throw Error("Unknown member");
    me.friends = [...new Set([...me.friends, v])];
  }
  if (["accept", "decline"].includes(op)) me.requests = remove(me.requests, v);
  if (["remove", "block"].includes(op)) me.friends = remove(me.friends, v);
  if (["block", "unblock"].includes(op)) me.blocked = toggle(me.blocked, v);
  if (op === "send")
    d.posts.push({
      ...p,
      author: u,
      id: uid(),
      reactions: {},
      at: new Date().toISOString(),
    });
  if (op === "pin") m.pinned = !m.pinned;
  if (op === "delete") d.posts = d.posts.filter((x) => x.id !== m.id);
  if (op === "edit") {
    m.body = p.body;
    m.edited = true;
  }
  if (op === "react")
    m.reactions[p.emoji] = toggle(m.reactions[p.emoji] || [], u);
  if (op === "channel" || op === "voice") {
    if ([...r.channels, ...r.voice].includes(p.name))
      throw Error("Name in use");
    r[op === "voice" ? "voice" : "channels"].push(p.name);
  }
  if (op === "rename") r.name = p.name;
  if (op === "rotate") r.code = uid();
  if (op === "drop") {
    if (r.channels.includes(p.name) && r.channels.length === 1)
      throw Error("Keep one text channel");
    r.channels = remove(r.channels, p.name);
    r.voice = remove(r.voice, p.name);
    d.posts = d.posts.filter((x) => x.room !== r.id || x.channel !== p.name);
  }
  if (["kick", "ban", "demote", "promote"].includes(op))
    r.admins = op === "promote" ? [...r.admins, v] : remove(r.admins, v);
  if (["kick", "ban"].includes(op)) r.members = remove(r.members, v);
  if (op === "ban") r.banned.push(v);
  if (op === "unban") r.banned = remove(r.banned, v);
  if (["destroy", "leave"].includes(op))
    d.rooms = d.rooms.filter((x) => x.id !== r.id);
  return "";
}
