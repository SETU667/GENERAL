import {
  useState,
  useRef,
  useEffect,
  type ReactNode,
  type FormEvent,
} from "react";
import { createRoot } from "react-dom/client";
import { createAvatar } from "@dicebear/core";
import * as art from "@dicebear/adventurer";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import {
  Hash,
  Volume2,
  Plus,
  ChevronDown,
  ChevronRight,
  Settings,
  Mic,
  MicOff,
  Search,
  Pin,
  Bell,
  BellOff,
  Users,
  UserPlus,
  Smile,
  SendHorizontal,
  Reply,
  Pencil,
  Trash2,
  Compass,
  Crown,
  Gamepad2,
  CodeXml,
  Music2,
  Flower2,
  MessageCircle,
  Copy,
  LogOut,
  X,
  Menu,
  ChartNoAxesColumn,
  Bookmark,
  Check,
  Shield,
  Link2,
  Phone,
  MessagesSquare,
  AtSign,
  Ellipsis,
  Download,
  ArrowUpRight,
  Inbox,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import { api, type Post, type Person, type Room } from "./data";
import { useStore } from "./store";
import { useLive } from "./live";
const colors = [
  "#b2a4fd",
  "#f3afbc",
  "#8dded8",
  "#ffc77e",
  "#c2a4ff",
  "#8fc2ff",
  "#f599bb",
  "#86e4bc",
];
const faces = new Map<string, string>();
function Avatar({
  p,
  online = false,
  dot = false,
}: {
  p?: Person;
  online?: boolean;
  dot?: boolean;
}) {
  const seed = p?.face || "Orbit";
  if (!faces.has(seed))
    faces.set(seed, createAvatar(art, { seed, scale: 108 }).toDataUri());
  return (
    <span
      className="avatar"
      style={{ background: colors[(p?.name.charCodeAt(0) || 0) % 8] }}
    >
      <img src={faces.get(seed)} alt="" />
      {dot && <i className={!online ? "Offline" : p?.status} />}
    </span>
  );
}
function Btn({
  label,
  children,
  onClick,
  cls = "",
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  cls?: string;
}) {
  return (
    <button
      title={label}
      aria-label={label}
      className={"icon " + cls}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <header>
          <h2>{title}</h2>
          <Btn label="Close" onClick={close}>
            <X />
          </Btn>
        </header>
        {children}
      </div>
    </dialog>
  );
}
const emojis = [
  "🔥",
  "💜",
  "🙌",
  "😂",
  "👀",
  "❤️",
  "🚀",
  "👍",
  "👏",
  "✨",
  "🎉",
  "💯",
  "😎",
  "😭",
  "🤔",
  "🫡",
  "✅",
  "🪐",
  "😍",
  "😅",
  "🤝",
  "👋",
  "💡",
  "🥳",
];
function Auth({
  demo,
  configured,
  hasGoogle,
  signed,
}: {
  demo: () => void;
  configured: boolean;
  hasGoogle: boolean;
  signed: (id: string) => void;
}) {
  const [signup, S] = useState(false),
    [wait, W] = useState(false),
    [msg, M] = useState(
      new URLSearchParams(location.search).has("error")
        ? "Google sign-in failed or was cancelled. For a password account, use email sign-in."
        : "",
    );
  function google() {
    if (!hasGoogle)
      return M(
        "Google sign-in needs MongoDB and Google OAuth credentials. See SETUP.md.",
      );
    location.assign("/api/orbit?op=google");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!configured)
      return M("Set MONGODB_URI in the server environment to enable accounts.");
    W(true);
    const f = new FormData(e.currentTarget),
      data = {
        email: String(f.get("email")),
        password: String(f.get("password")),
      };
    try {
      signed((await api(signup ? "register" : "login", data)).id);
    } catch (e) {
      M((e as Error).message);
    } finally {
      W(false);
    }
  }
  return (
    <div className="auth">
      <form onSubmit={submit}>
        <div className="brand">
          <img src="/orbit.svg" />
          Orbit
        </div>
        <h1>{signup ? "Join Orbit" : "Welcome back"}</h1>
        <p>
          {signup
            ? "Create your account to join a community."
            : "Sign in to pick up where you left off."}
        </p>
        <button
          className="google"
          type="button"
          disabled={wait}
          onClick={google}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.76h3.57c2.08-1.92 3.28-4.74 3.28-8.08z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.67l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88z"
            />
            <path
              fill="#EA4335"
              d="M12 5.37c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.06L5.84 9.9A6.52 6.52 0 0 1 12 5.37z"
            />
          </svg>
          Continue with Google
        </button>
        <div className="divider">or use email</div>
        <label>
          Email
          <input type="email" required name="email" />
        </label>
        <label>
          Password
          <input type="password" required minLength={8} name="password" />
        </label>
        {(msg || !configured) && (
          <p className="setup" role="status">
            {msg ||
              "Online accounts need MongoDB setup. You can explore the demo below."}
          </p>
        )}
        <button className="primary" disabled={wait}>
          {signup ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          onClick={() => {
            S(!signup);
            M("");
          }}
        >
          {signup ? "Already registered? Sign in" : "Create a free account"}
        </button>
        <button className="tour" type="button" onClick={demo}>
          Explore the demo <ArrowUpRight />
        </button>
      </form>
    </div>
  );
}
function Root() {
  const [id, I] = useState<string | null>(null),
    [demo, D] = useState(
      new URLSearchParams(location.search).get("demo") === "1",
    ),
    [config, F] = useState({ configured: false, google: false });
  useEffect(() => {
    fetch("/api/orbit?op=session")
      .then((r) => r.json())
      .then((data) => {
        F(data);
        I(data.id || "");
      })
      .catch(() => I(""));
    const expire = () => I("");
    window.addEventListener("expired", expire);
    return () => window.removeEventListener("expired", expire);
  }, []);
  if (id === null && !demo) return <div className="auth">Opening Orbit…</div>;
  if (!id && !demo)
    return (
      <Auth
        configured={config.configured}
        hasGoogle={config.google}
        signed={I}
        demo={() => {
          history.replaceState({}, "", "/?demo=1");
          D(true);
        }}
      />
    );
  return (
    <App
      key={demo ? "demo" : id}
      user={demo ? "0" : id!}
      cloud={!demo}
      exit={async () => {
        if (!demo) {
          try {
            await api("logout");
            I("");
          } catch {
            alert("Sign out failed. Retry when online.");
            return;
          }
        }
        D(false);
        history.replaceState({}, "", "/");
      }}
    />
  );
}
function VoiceNote({
  done,
  fail,
}: {
  done: (f: File) => void;
  fail: (s: string) => void;
}) {
  const ref = useRef<MediaRecorder | null>(null),
    [recording, Set] = useState(false),
    alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
      const r = ref.current;
      if (r) {
        r.onstop = null;
        r.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );
  async function click() {
    if (ref.current) {
      if (ref.current.state === "recording") ref.current.stop();
      return;
    }
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const recorder = (ref.current = new MediaRecorder(stream, {
          audioBitsPerSecond: 48000,
        })),
        chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      const timer = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 60000);
      recorder.onstop = () => {
        clearTimeout(timer);
        recorder.stream.getTracks().forEach((t) => t.stop());
        ref.current = null;
        Set(false);
        if (chunks.length)
          done(
            new File(
              chunks,
              [
                "voice-note",
                recorder.mimeType.includes("mp4") ? "m4a" : "webm",
              ].join("."),
              { type: recorder.mimeType },
            ),
          );
      };
      recorder.start();
      Set(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      fail("Allow microphone access to record a voice note.");
    }
  }
  return (
    <Btn
      label={recording ? "Finish recording" : "Record voice note (60 seconds)"}
      cls={recording ? "danger" : ""}
      onClick={click}
    >
      {recording ? <Check /> : <Mic />}
    </Btn>
  );
}
function Attachment({
  file,
  name,
  open,
}: {
  file: string;
  name: string;
  open: (s: string) => void;
}) {
  const [src, S] = useState("");
  useEffect(() => {
    let ok = true;
    if (file === "/horizon.svg" || file.startsWith("data:")) S(file);
    else S("/api/orbit?op=file&id=" + encodeURIComponent(file));
    return () => {
      ok = false;
    };
  }, [file]);
  if (!src) return <span>Attachment unavailable</span>;
  if (/\.(m4a|webm|mp3|wav|ogg)$/i.test(name))
    return (
      <audio controls preload="none" src={src} style={{ maxWidth: "100%" }} />
    );
  return /\.(png|jpe?g|webp|gif)$/i.test(name) || src === "/horizon.svg" ? (
    <button className="picture" onClick={() => open(src)}>
      <img src={src} alt={name} />
    </button>
  ) : (
    <a href={src} download={name} target="_blank" rel="noopener noreferrer">
      <Download /> {name}
    </a>
  );
}
const incoming = new URLSearchParams(location.search).get("invite");
if (incoming && /^[a-f0-9-]{36}$/i.test(incoming))
  sessionStorage.setItem("orbit.pending", incoming);
let invite = sessionStorage.getItem("orbit.pending");

function App({
  user,
  cloud,
  exit,
}: {
  user: string;
  cloud: boolean;
  exit: () => void;
}) {
  const [thread, Thread] = useState(""),
    [seen, Seen] = useState<Record<string, string>>(() =>
      JSON.parse(localStorage.getItem("seen" + user) || "{}"),
    );
  const [rid, R] = useState(cloud ? "" : "s0"),
    [channel, C] = useState("general"),
    [toast, N] = useState(""),
    [modal, O] = useState(cloud && invite ? "Join server" : ""),
    [pick, P] = useState(""),
    [target, T] = useState<Post>(),
    [text, I] = useState(""),
    [reply, Y] = useState<Post>(),
    [edit, E] = useState<Post>(),
    [file, F] = useState<File>(),
    [zoom, Z] = useState(""),
    [left, L] = useState(false),
    [right, H] = useState(innerWidth > 1050),
    [home, A] = useState(false),
    [search, Q] = useState(""),
    [filter, G] = useState(""),
    [busy, B] = useState(false),
    [old, U] = useState<Post[]>([]),
    [part, J] = useState(""),
    [muted, M] = useState(false),
    [saved, S] = useState<string[]>(
      JSON.parse(localStorage.getItem("saved" + user) || "[]"),
    );
  const timer = useRef<number>(0),
    input = useRef<HTMLTextAreaElement>(null),
    upload = useRef<HTMLInputElement>(null),
    feed = useRef<HTMLDivElement>(null),
    near = useRef(true);
  function note(s: string) {
    N(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => N(""), 3800);
  }
  const { d, run, loaded, older } = useStore(user, cloud, rid, channel, note);
  const person = (id: string) => d.people.find((p) => p.id === id),
    me = person(user),
    room = d.rooms.find((r) => r.id === rid),
    dm = room?.dm,
    owner = room?.owner === user,
    admin = owner || !!room?.admins.includes(user);
  const live = useLive(rid, user, cloud, note);
  function online(p: Person) {
    return (
      p.status !== "Invisible" &&
      (cloud
        ? p.id === user || live.members.some((x) => x.user === p.id)
        : p.status !== "Offline")
    );
  }
  function title(r: Room) {
    return r.dm
      ? person(r.members.find((i) => i !== user)!)?.name || "Direct message"
      : r.name;
  }
  function close() {
    if (modal === "Join server") {
      invite = null;
      sessionStorage.removeItem("orbit.pending");
      history.replaceState({}, "", location.pathname);
    }
    O("");
    T(undefined);
  }
  function nav(id: string, ch?: string) {
    const r = d.rooms.find((x) => x.id === id);
    R(id);
    C(ch || r?.channels[0] || "general");
    L(false);
    A(!!r?.dm);
    close();
  }
  useEffect(() => {
    if (!loaded) return;
    if (!room && d.rooms.length) {
      const first = d.rooms[0];
      R(first.id);
      C(first.channels[0]);
      A(first.dm);
    } else if (room && !room.channels.includes(channel)) C(room.channels[0]);
    else if (!d.rooms.length) R("");
  }, [d.rooms, loaded, rid]);
  useEffect(() => {
    I("");
    Y(undefined);
    E(undefined);
    F(undefined);
    Q("");
    G("");
    Thread("");
    U([]);
    near.current = true;
  }, [rid, channel]);
  const posts = [
    ...new Map(
      [...old, ...d.posts]
        .filter(
          (x) =>
            x.room === rid &&
            x.channel === channel &&
            !me?.blocked.includes(x.author),
        )
        .map((x) => [x.id, x]),
    ).values(),
  ];
  const descendants = new Set([thread]);
  for (const p of posts)
    if (p.reply && descendants.has(p.reply)) descendants.add(p.id);
  const visible = posts.filter(
    (x) =>
      (!thread || descendants.has(x.id)) &&
      (!filter ||
        (filter === "Pins"
          ? x.pinned
          : filter === "Saved"
            ? saved.includes(x.id)
            : x.body.includes("@" + me?.name))) &&
      (!search ||
        (x.body + " " + person(x.author)?.name)
          .toLowerCase()
          .includes(search.toLowerCase())),
  );
  const last = posts.at(-1);
  function unread(id: string, ch: string) {
    const date = cloud
      ? d.rooms.find((x) => x.id === id)?.latest?.[ch]
      : d.posts.filter((p) => p.room === id && p.channel === ch).at(-1)?.at;
    return (
      !!date &&
      (id !== rid || ch !== channel) &&
      Date.parse(date) > Date.parse(seen[id + ch] || "1970-01-01")
    );
  }
  useEffect(() => {
    if (!last) return;
    const val = { ...seen, [rid + channel]: last.at };
    Seen(val);
    localStorage.setItem("seen" + user, JSON.stringify(val));
  }, [rid, channel, last?.at]);
  useEffect(() => {
    if (near.current && feed.current)
      feed.current.scrollTop = feed.current.scrollHeight;
    if (
      cloud &&
      last &&
      Date.now() - Date.parse(last.at) < 10000 &&
      last.author !== user &&
      document.hidden &&
      !muted &&
      "Notification" in window &&
      Notification.permission === "granted"
    )
      new Notification("Orbit · " + channel, { body: last.body.slice(0, 110) });
  }, [last?.id]);
  useEffect(() => {
    const q = matchMedia("(max-width:1050px)");
    const resize = () => {
      H(!q.matches);
      L(false);
    };
    q.addEventListener("change", resize);
    return () => q.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        L(false);
        if (innerWidth <= 1050) H(false);
        G("");
        Q("");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        O("Quick switch");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function show(id: string) {
    P(id);
    O("Member profile");
  }
  function copy(s: string) {
    navigator.clipboard
      .writeText(s)
      .then(() => note("Copied"))
      .catch(() => note("Clipboard unavailable"));
  }
  function focus() {
    setTimeout(() => input.current?.focus(), 50);
  }
  async function act(op: string, args: Record<string, unknown> = {}) {
    const id = await run(op, args);
    if (id !== null) {
      close();
      if (id) {
        nav(id, op === "dm" ? "chat" : undefined);
        A(op === "dm");
      }
      if (op === "delete") U((prev) => prev.filter((x) => x.id !== args.id));
      if (op === "friend")
        note(cloud ? "Friend request sent" : "Friend added in demo");
    }
  }
  async function send() {
    if (busy || (!text.trim() && !file) || !room) return;
    B(true);
    try {
      const data: Record<string, unknown> = { body: text.trim() };
      if (reply) data.reply = reply.id;
      else if (thread) data.reply = thread;
      if (file) {
        if (file.size > (cloud ? 2097152 : 1000000))
          throw Error(
            cloud ? "Maximum file size is 2 MB" : "Demo limit is 1 MB",
          );
        data.filename = file.name.slice(-150);
        data.file = await new Promise((ok, fail) => {
          const r = new FileReader();
          r.onload = () => ok(r.result);
          r.onerror = fail;
          r.readAsDataURL(file);
        });
      }
      near.current = true;
      if (
        (await run(edit ? "edit" : "send", {
          ...data,
          ...(edit ? { id: edit.id } : {}),
        })) !== null
      ) {
        I("");
        Y(undefined);
        E(undefined);
        F(undefined);
        live.type("");
        G("");
        Q("");
        focus();
      }
    } catch (e) {
      note((e as Error).message);
    } finally {
      B(false);
    }
  }
  if (!loaded || !me)
    return (
      <div className="auth">
        {toast || "Opening Orbit…"}
        <button onClick={exit}>Sign out</button>
      </div>
    );
  const members = d.people.filter((x) => room?.members.includes(x.id)),
    other = person(pick);
  const typing = [
    ...new Set(
      live.members
        .filter((x) => x.key !== live.own && x.typing === channel)
        .map((x) => person(x.user)?.name),
    ),
  ].join(", ");
  function member(p: Person) {
    return (
      <button className="member" key={p.id} onClick={() => show(p.id)}>
        <Avatar p={p} dot online={online(p)} />
        <div>
          <strong>
            {p.name}{" "}
            {room?.owner === p.id ? (
              <Crown className="gold" />
            ) : room?.admins.includes(p.id) ? (
              <Shield className="purple" />
            ) : null}
          </strong>
          {p.bio && <small>{p.bio}</small>}
        </div>
      </button>
    );
  }
  function reaction(m: Post, emoji: string) {
    run("react", { id: m.id, emoji });
    close();
  }
  function post(m: Post, index: number) {
    const p = person(m.author),
      quoted = posts.find((x) => x.id === m.reply),
      date = new Date(m.at),
      prev = visible[index - 1];
    const today = date.toDateString() === new Date().toDateString();
    return (
      <div key={m.id}>
        {(!prev ||
          new Date(prev.at).toDateString() !== date.toDateString()) && (
          <div className="date">
            {today
              ? "Today"
              : date.toLocaleDateString(undefined, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
          </div>
        )}
        <article
          id={"msg" + m.id}
          className={m.body.includes("@" + me?.name) ? "mention" : ""}
        >
          <div className="tools">
            <Btn
              label="React"
              onClick={() => {
                T(m);
                O("Emoji");
              }}
            >
              <Smile />
            </Btn>
            <Btn
              label="Reply"
              onClick={() => {
                Y(m);
                E(undefined);
                focus();
              }}
            >
              <Reply />
            </Btn>
            <Btn
              label="Message actions"
              onClick={() => {
                T(m);
                O("Message");
              }}
            >
              <Ellipsis />
            </Btn>
          </div>
          <button className="face" onClick={() => show(m.author)}>
            <Avatar p={p} />
          </button>
          <div className="content">
            <div className="author">
              <button onClick={() => show(m.author)}>
                {p?.name || "Former member"}
              </button>
              {room?.admins.includes(m.author) && (
                <span className="badge">MOD</span>
              )}
              <time title={date.toLocaleString()}>
                {date.toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </time>
              {m.edited && <small>edited</small>}
              {m.pinned && <Pin size={13} />}
            </div>
            {m.reply && (
              <button
                className="quote"
                onClick={() =>
                  document
                    .getElementById("msg" + m.reply)
                    ?.scrollIntoView({ block: "center" })
                }
              >
                <Reply />
                {person(quoted?.author || "")?.name} ·{" "}
                {quoted?.body || "Earlier message"}
              </button>
            )}
            <div className="body">
              <Markdown
                remarkPlugins={[gfm]}
                components={{
                  img: ({ alt }) => <span>{alt}</span>,
                  a: ({ href, children }) => (
                    <a target="_blank" rel="noopener noreferrer" href={href}>
                      {children}
                    </a>
                  ),
                }}
              >
                {m.body}
              </Markdown>
            </div>
            {m.file && (
              <Attachment
                file={m.file}
                name={m.filename || "file"}
                open={(s) => {
                  Z(s);
                  O("Image");
                }}
              />
            )}
            {Array.isArray(m.poll) && (
              <div className="poll">
                {m.poll.map((x, i) => (
                  <button
                    key={i}
                    className={
                      m.reactions["#" + i]?.includes(user) ? "selected" : ""
                    }
                    onClick={() => reaction(m, "#" + i)}
                  >
                    {String(x)} <b>{m.reactions["#" + i]?.length || 0}</b>
                  </button>
                ))}
              </div>
            )}
            <div className="reactions">
              {Object.entries(m.reactions).map(([k, a]) =>
                !k.startsWith("#") && a.length ? (
                  <button
                    className={a.includes(user) ? "selected" : ""}
                    key={k}
                    title={a.map((x) => person(x)?.name).join(", ")}
                    onClick={() => reaction(m, k)}
                  >
                    {k} <span>{a.length}</span>
                  </button>
                ) : null,
              )}
              {Object.values(m.reactions).some((a) => a.length) && (
                <Btn
                  label="Add reaction"
                  onClick={() => {
                    T(m);
                    O("Emoji");
                  }}
                >
                  <Smile />
                </Btn>
              )}
            </div>
          </div>
        </article>
      </div>
    );
  }
  const friendList = d.people.filter((p) => me.friends.includes(p.id));
  function tab(t: string) {
    Thread("");
    G(filter === t ? "" : t);
    Q("");
  }
  function channelLink(ch: string) {
    return (
      <button
        key={ch}
        className={"row " + (ch === channel ? "current" : "")}
        onClick={() => nav(rid, ch)}
      >
        <Hash />
        {ch}
        {(ch === channel || unread(rid, ch)) && <span className="activeDot" />}
      </button>
    );
  }
  const servers = d.rooms.filter((r) => !r.dm),
    dms = d.rooms.filter((r) => r.dm);
  return (
    <main>
      {(left || (right && innerWidth <= 1050)) && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => {
            L(false);
            H(false);
          }}
        />
      )}
      <div className={"nav " + (left ? "open" : "")}>
        <nav>
          <button
            className={"logo " + (home ? "chosen" : "")}
            title="Direct messages"
            onClick={() => A(!home)}
          >
            <img src="/orbit.svg" alt="Orbit" />
          </button>
          <hr />
          {servers.map((r, i) => {
            const Icon = [Flower2, Gamepad2, CodeXml, Music2][i];
            return (
              <button
                className={"server " + (!home && r.id === rid ? "chosen" : "")}
                key={r.id}
                title={r.name}
                onClick={() => nav(r.id)}
              >
                {Icon ? <Icon /> : r.name.slice(0, 2).toUpperCase()}
              </button>
            );
          })}
          <Btn label="Create server" onClick={() => O("Create server")}>
            <Plus />
          </Btn>
          <Btn label="Join server" onClick={() => O("Join server")}>
            <Compass />
          </Btn>
        </nav>
        <aside className="channels">
          <header>
            <button
              className="space"
              onClick={() =>
                O(home ? "Friends" : room ? "Server settings" : "Create server")
              }
            >
              {home ? "Messages" : room?.name || "Orbit"}
              <ChevronDown />
            </button>
            <Btn
              label="Invite people"
              onClick={() => O(home || !room ? "Friends" : "Invite people")}
            >
              <UserPlus />
            </Btn>
          </header>
          <div className="channelList">
            {!home && room && !dm ? (
              <>
                <button className="banner" onClick={() => O("Invite people")}>
                  <span>
                    <UserPlus /> Invite friends
                  </span>
                </button>
                <button className="row" onClick={() => O("Quick switch")}>
                  <Search />
                  Quick switch <kbd>⌘ K</kbd>
                </button>
                <button className="row" onClick={() => O("Friends")}>
                  <MessagesSquare />
                  Messages{" "}
                  {me.requests.length > 0 && <b>{me.requests.length}</b>}
                </button>
                {["Text channels", "Voice channels"].map((name, i) => (
                  <section key={name}>
                    <div className="group">
                      <button onClick={() => J(part === name ? "" : name)}>
                        {part === name ? <ChevronRight /> : <ChevronDown />}
                        {name}
                      </button>
                      {admin && (
                        <Btn
                          label={i ? "New voice channel" : "New text channel"}
                          onClick={() =>
                            O(i ? "New voice channel" : "New text channel")
                          }
                        >
                          <Plus />
                        </Btn>
                      )}
                    </div>
                    {part !== name &&
                      (i
                        ? room.voice.map((x) => (
                            <div key={x}>
                              <button
                                className={
                                  "row " + (live.voice === x ? "current" : "")
                                }
                                onClick={() => live.join(x)}
                              >
                                <Volume2 />
                                {x}
                              </button>
                              {live.members
                                .filter((t) => t.voice === x)
                                .map((t) => (
                                  <small className="caller" key={t.key}>
                                    {person(t.user)?.name}{" "}
                                    {t.mute && " · muted"}
                                  </small>
                                ))}
                            </div>
                          ))
                        : room.channels.map(channelLink))}
                  </section>
                ))}
              </>
            ) : (
              <>
                <button className="row" onClick={() => O("Friends")}>
                  <Users />
                  Friends & requests
                </button>
                <button className="row" onClick={() => O("Quick switch")}>
                  <Search />
                  Find conversation
                </button>
                <div className="group">Direct messages</div>
                {dms.map((r) => (
                  <button
                    className={"row " + (rid === r.id ? "current" : "")}
                    key={r.id}
                    onClick={() => nav(r.id)}
                  >
                    <MessageCircle />
                    {title(r)}
                    {unread(r.id, "chat") && <span className="activeDot" />}
                  </button>
                ))}
                {friendList.map((p) => (
                  <button
                    className="row"
                    key={p.id}
                    onClick={() => act("dm", { user: p.id })}
                  >
                    <Avatar p={p} />
                    {p.name}
                  </button>
                ))}
                <button className="row" onClick={() => O("Join server")}>
                  <Compass />
                  Join server
                </button>
              </>
            )}
          </div>
          {cloud && rid && (
            <div className="net" title="Realtime server status">
              {live.connected ? "●  Connected" : "○  Reconnecting…"}
            </div>
          )}
          <footer>
            <button onClick={() => O("Profile settings")}>
              <Avatar p={me} dot online={online(me)} />
              <div>
                <strong>{me.name}</strong>
                <small>{cloud ? me.status : "Demo mode"}</small>
              </div>
            </button>
            <Btn
              label="Voice controls"
              onClick={() => (live.voice ? live.toggle() : O("Voice rooms"))}
            >
              {live.mute ? <MicOff /> : <Mic />}
            </Btn>
            <Btn label="Settings" onClick={() => O("Profile settings")}>
              <Settings />
            </Btn>
          </footer>
        </aside>
      </div>
      <div className="workspace">
        <header className="top">
          <Btn label="Menu" cls="mobile" onClick={() => L(true)}>
            <Menu />
          </Btn>
          {room ? dm ? <AtSign /> : <Hash /> : null}
          <h2>{room ? (dm ? title(room) : channel) : "Orbit"}</h2>
          {room && !dm && (
            <span className="topic">
              {channel === "general" ? "A little bit of everything" : room.name}
            </span>
          )}
          <div className="toptools">
            {dm && (
              <Btn label="Start call" onClick={() => live.join("Call")}>
                <Phone />
              </Btn>
            )}
            <Btn
              label="Notifications"
              cls="optional"
              onClick={async () => {
                if (!muted) {
                  M(true);
                  note("Notifications muted");
                } else {
                  M(false);
                  if ("Notification" in window)
                    await Notification.requestPermission();
                  note("Notifications enabled for this channel when hidden");
                }
              }}
            >
              {muted ? <BellOff /> : <Bell />}
            </Btn>
            <Btn
              label="Pinned messages"
              cls={filter === "Pins" ? "hot" : ""}
              onClick={() => tab("Pins")}
            >
              <Pin />
            </Btn>
            <Btn
              label="Member list"
              cls={right ? "hot" : ""}
              onClick={() => H(!right)}
            >
              <Users />
            </Btn>
            <label className="search">
              <Search />
              <input
                aria-label="Search messages"
                placeholder="Search"
                value={search}
                onChange={(e) => Q(e.target.value)}
              />
            </label>
            <Btn label="Inbox" onClick={() => O("Inbox")}>
              <Inbox />
            </Btn>
          </div>
        </header>
        <div className="center">
          <div className="chat">
            {live.controls}
            {live.tiles}
            {!room ? (
              <div className="empty">
                <img src="/orbit.svg" />
                <h1>Welcome to Orbit</h1>
                <p>Start your own community or join with an invite.</p>
                <button className="primary" onClick={() => O("Create server")}>
                  Create server
                </button>
                <button onClick={() => O("Join server")}>Join server</button>
                <button onClick={() => O("Profile settings")}>
                  Set your profile
                </button>
              </div>
            ) : (
              <>
                {(filter || search || thread) && (
                  <div className="strip">
                    {thread ? "Thread" : filter || "Search results"} ·{" "}
                    {visible.length} in loaded messages
                    <Btn
                      label="Clear filters"
                      onClick={() => {
                        Q("");
                        G("");
                        Thread("");
                      }}
                    >
                      <X />
                    </Btn>
                  </div>
                )}
                <div
                  className="feed"
                  ref={feed}
                  onScroll={(e) => {
                    const x = e.currentTarget;
                    near.current =
                      x.scrollHeight - x.scrollTop - x.clientHeight < 110;
                  }}
                >
                  {cloud && posts.length >= 80 && (
                    <button
                      onClick={async () => {
                        const a = await older(posts[0].at);
                        if (!a.length) note("Beginning of channel");
                        else U([...a, ...old]);
                      }}
                    >
                      Load earlier messages
                    </button>
                  )}
                  {!visible.length && (
                    <div className="empty">
                      {search || filter
                        ? "No matching messages"
                        : "Start the conversation in " +
                          (dm ? title(room) : "#" + channel)}
                    </div>
                  )}
                  {visible.map(post)}
                </div>
                <div className="dock">
                  {(reply || edit || file) && (
                    <div className="strip">
                      {file
                        ? file.name
                        : edit
                          ? "Editing your message"
                          : "Replying to " + person(reply!.author)?.name}
                      <Btn
                        label="Cancel"
                        onClick={() => {
                          if (edit) I("");
                          Y(undefined);
                          E(undefined);
                          F(undefined);
                        }}
                      >
                        <X />
                      </Btn>
                    </div>
                  )}
                  <div
                    className="composer"
                    onDrop={(e) => {
                      e.preventDefault();
                      if (!edit) F(e.dataTransfer.files[0]);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                  >
                    <input
                      type="file"
                      hidden
                      ref={upload}
                      onChange={(e) => {
                        F(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    {!edit && (
                      <Btn
                        label="Attach file"
                        cls="attach"
                        onClick={() => upload.current?.click()}
                      >
                        <Plus />
                      </Btn>
                    )}
                    <textarea
                      ref={input}
                      rows={Math.min(5, text.split("\n").length)}
                      value={text}
                      maxLength={4000}
                      disabled={busy}
                      onPaste={(e) => {
                        if (e.clipboardData.files.length && !edit)
                          F(e.clipboardData.files[0]);
                      }}
                      onChange={(e) => {
                        I(e.target.value);
                        live.type(e.target.value ? channel : "");
                      }}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          send();
                        }
                      }}
                      placeholder={
                        "Message " + (dm ? title(room) : "#" + channel)
                      }
                    />
                    {!edit && !file && (
                      <VoiceNote key={rid + channel} done={F} fail={note} />
                    )}
                    <Btn label="Create poll" onClick={() => O("Create poll")}>
                      <ChartNoAxesColumn />
                    </Btn>
                    <Btn label="Emoji" onClick={() => O("Emoji")}>
                      <Smile />
                    </Btn>
                    <Btn label="Send message" cls="send" onClick={send}>
                      <SendHorizontal />
                    </Btn>
                  </div>
                  <div className="typing">
                    {typing && typing + " is typing…"}
                  </div>
                </div>
              </>
            )}
          </div>
          {right && room && (
            <aside className="members">
              <header>
                <h3>
                  Members <small>{members.length}</small>
                </h3>
                <Btn
                  label="Invite"
                  onClick={() => O(dm ? "Friends" : "Invite people")}
                >
                  <UserPlus />
                </Btn>
                <Btn
                  label="Close members"
                  cls="compact"
                  onClick={() => H(false)}
                >
                  <X />
                </Btn>
              </header>
              {[true, false].map((on) => {
                const list = members.filter((x) => online(x) === on);
                return list.length ? (
                  <section key={String(on)} className={on ? "" : "off"}>
                    <div className="group">
                      {on ? "Online" : "Offline"} — {list.length}
                    </div>
                    {list.map(member)}
                  </section>
                ) : null;
              })}
            </aside>
          )}
        </div>
      </div>
      {modal && (
        <Dialog key={modal} title={modal} close={close}>
          {toast && <div className="notice">{toast}</div>}
          {modal === "Image" && (
            <>
              <img className="zoom" src={zoom} />
              <a href={zoom} download target="_blank" rel="noopener noreferrer">
                Open original
              </a>
            </>
          )}
          {modal === "Emoji" && (
            <div className="emoji">
              {emojis.map((x) => (
                <button
                  key={x}
                  onClick={() => {
                    if (target) reaction(target, x);
                    else {
                      I(text + x);
                      close();
                      focus();
                    }
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
          )}
          {modal === "Message" && target && (
            <>
              <button
                onClick={() => {
                  Thread(target.id);
                  Y(target);
                  G("");
                  Q("");
                  close();
                  focus();
                }}
              >
                <MessagesSquare />
                Open thread
              </button>
              <button
                onClick={() => {
                  S((s) => {
                    const a = s.includes(target.id)
                      ? s.filter((x) => x !== target.id)
                      : [...s, target.id];
                    localStorage.setItem("saved" + user, JSON.stringify(a));
                    return a;
                  });
                  close();
                }}
              >
                <Bookmark />
                {saved.includes(target.id) ? "Unsave" : "Save message"}
              </button>
              <button
                onClick={() => {
                  Y(target);
                  E(undefined);
                  close();
                  focus();
                }}
              >
                <Reply />
                Reply
              </button>
              <button onClick={() => O("Emoji")}>
                <Smile />
                React
              </button>
              <button
                onClick={() => {
                  copy(target.body);
                  close();
                }}
              >
                <Copy />
                Copy text
              </button>
              {(admin || dm) && (
                <button onClick={() => act("pin", { id: target.id })}>
                  <Pin />
                  {target.pinned ? "Unpin" : "Pin message"}
                </button>
              )}
              {target.author === user && (
                <button
                  onClick={() => {
                    E(target);
                    Y(undefined);
                    F(undefined);
                    I(target.body);
                    close();
                    focus();
                  }}
                >
                  <Pencil />
                  Edit message
                </button>
              )}
              {(target.author === user || admin) && (
                <button
                  className="danger"
                  onClick={() => {
                    if (confirm("Delete message?"))
                      act("delete", { id: target.id });
                  }}
                >
                  <Trash2 />
                  Delete message
                </button>
              )}
            </>
          )}
          {modal === "Inbox" && (
            <>
              {["Pins", "Saved", "Mentions"].map((x) => (
                <button
                  key={x}
                  onClick={() => {
                    Thread("");
                    G(x);
                    close();
                  }}
                >
                  {x} in this channel
                </button>
              ))}
              <button onClick={() => O("Friends")}>
                Friend requests · {me.requests.length}
              </button>
            </>
          )}
          {modal === "Friends" && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  act("friend", {
                    user: String(
                      new FormData(e.currentTarget).get("id"),
                    ).trim(),
                  });
                }}
              >
                <label>
                  Add friend by member ID
                  <input required name="id" />
                </label>
                <button className="primary">Send request</button>
              </form>
              <button onClick={() => copy(user)}>
                <Copy />
                Copy my ID
              </button>
              {me.requests.map((x) => (
                <div className="strip" key={x}>
                  {person(x)?.name}
                  <button onClick={() => act("accept", { user: x })}>
                    Accept
                  </button>
                  <button onClick={() => act("decline", { user: x })}>
                    Decline
                  </button>
                </div>
              ))}
              <p>Friends · {friendList.length}</p>
              {friendList.map(member)}
              {me.blocked.map((x) => (
                <button key={x} onClick={() => act("unblock", { user: x })}>
                  Unblock {person(x)?.name}
                </button>
              ))}
              <button
                onClick={() => {
                  A(true);
                  close();
                }}
              >
                Open direct messages
              </button>
            </>
          )}
          {modal === "Member profile" && other && (
            <>
              {member(other)}
              <p>{other.bio}</p>
              <button onClick={() => copy(pick)}>
                <Copy />
                Copy member ID
              </button>
              {pick === user ? (
                <button onClick={() => O("Profile settings")}>
                  Edit profile
                </button>
              ) : (
                <>
                  <button onClick={() => act("dm", { user: pick })}>
                    <MessageCircle />
                    Message
                  </button>
                  <button
                    onClick={() => {
                      I(text + "@" + other.name + " ");
                      close();
                      focus();
                    }}
                  >
                    <AtSign />
                    Mention
                  </button>
                  <button
                    onClick={() =>
                      act(me.friends.includes(pick) ? "remove" : "friend", {
                        user: pick,
                      })
                    }
                  >
                    <UserPlus />
                    {me.friends.includes(pick) ? "Remove friend" : "Add friend"}
                  </button>
                  <button
                    className="danger"
                    onClick={() =>
                      act(me.blocked.includes(pick) ? "unblock" : "block", {
                        user: pick,
                      })
                    }
                  >
                    {me.blocked.includes(pick) ? "Unblock" : "Block"}
                  </button>
                  {owner &&
                    room?.members.includes(pick) &&
                    [
                      room.admins.includes(pick) ? "demote" : "promote",
                      "kick",
                      "ban",
                    ].map((op) => (
                      <button
                        key={op}
                        onClick={() => {
                          if (confirm(op + " " + other.name + "?"))
                            act(op, { user: pick });
                        }}
                      >
                        {op} · {room.name}
                      </button>
                    ))}
                </>
              )}
            </>
          )}
          {modal === "Voice rooms" &&
            room?.voice.map((x) => (
              <button
                key={x}
                onClick={() => {
                  live.join(x);
                  close();
                }}
              >
                <Volume2 />
                {x}
              </button>
            ))}
          {modal === "Quick switch" && (
            <Quick rooms={d.rooms} label={title} nav={nav} />
          )}
          {modal === "Invite people" && room && (
            <>
              <p>
                {cloud
                  ? "Anyone with this link can join until you rotate it."
                  : "Demo links work in this browser only. Connect MongoDB for shareable invites."}
              </p>
              <input
                readOnly
                value={location.origin + "/?invite=" + room.code}
              />
              <button
                className="primary"
                onClick={() => copy(location.origin + "/?invite=" + room.code)}
              >
                <Link2 />
                Copy invite
              </button>
              {admin && (
                <button onClick={() => act("rotate")}>Reset invite</button>
              )}
            </>
          )}
          {modal === "Server settings" && room && (
            <>
              {admin && (
                <>
                  <Form
                    label="Rename server"
                    value={room.name}
                    action={(name) => act("rename", { name })}
                  />
                  <p>Remove channels</p>
                  {[...room.channels, ...room.voice].map((x) => (
                    <button
                      key={x}
                      onClick={() => {
                        if (confirm("Remove " + x + " and its messages?"))
                          act("drop", { name: x });
                      }}
                    >
                      <Trash2 />
                      {x}
                    </button>
                  ))}
                </>
              )}
              {owner &&
                room.banned.map((x) => (
                  <button key={x} onClick={() => act("unban", { user: x })}>
                    Unban {x}
                  </button>
                ))}
              <button
                className="danger"
                onClick={() => {
                  if (
                    confirm(
                      owner
                        ? "Delete this server permanently?"
                        : "Leave this server?",
                    )
                  )
                    act(owner ? "destroy" : "leave");
                }}
              >
                {owner ? "Delete server" : "Leave server"}
              </button>
            </>
          )}
          {modal === "Create poll" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  poll = String(f.get("answers"))
                    .split("\n")
                    .map((x) => x.trim())
                    .filter(Boolean);
                if (poll.length < 2 || poll.length > 6)
                  return note("Enter 2–6 options");
                act("send", { body: String(f.get("question")), poll });
              }}
            >
              <label>
                Question
                <input name="question" required maxLength={200} />
              </label>
              <label>
                Options · one per line
                <textarea name="answers" required rows={5} maxLength={500} />
              </label>
              <small>Members can select multiple options.</small>
              <button className="primary">Publish poll</button>
            </form>
          )}
          {[
            "New text channel",
            "New voice channel",
            "Create server",
            "Join server",
          ].includes(modal) && (
            <Form
              label={modal}
              value={modal === "Join server" ? invite || "" : ""}
              action={(name) => {
                if (modal === "Join server") {
                  history.replaceState({}, "", location.pathname);
                  act("join", {
                    code: name.split("invite=").pop()?.split("&")[0],
                  });
                } else
                  act(
                    modal === "Create server"
                      ? "create"
                      : modal.includes("voice")
                        ? "voice"
                        : "channel",
                    {
                      name: modal.includes("text")
                        ? name.toLowerCase().replace(/\s+/g, "-")
                        : name,
                    },
                  );
              }}
            />
          )}
          {modal === "Profile settings" && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const p = Object.fromEntries(new FormData(e.currentTarget));
                  if (String(p.name).trim()) act("profile", p);
                }}
              >
                <label>
                  Display name
                  <input
                    name="name"
                    maxLength={32}
                    defaultValue={me.name}
                    required
                  />
                </label>
                <label>
                  About me
                  <input name="bio" maxLength={160} defaultValue={me.bio} />
                </label>
                <label>
                  Avatar seed · enter any nickname
                  <input name="face" maxLength={60} defaultValue={me.face} />
                </label>
                <label>
                  Status
                  <select name="status" defaultValue={me.status}>
                    {["Online", "Away", "Busy", "Invisible"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <button className="primary">Save profile</button>
              </form>
              <button onClick={() => copy(user)}>Copy member ID</button>
              <small>
                Avatars by{" "}
                <a
                  href="https://www.figma.com/community/file/1184595184137881796"
                  target="_blank"
                  rel="noreferrer"
                >
                  Lisa Wischofsky
                </a>{" "}
                via DiceBear ·{" "}
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CC BY 4.0
                </a>
              </small>
              {!cloud && (
                <>
                  <p>
                    Demo mode uses sample members and local browser storage.
                    Chat with other people by connecting MongoDB.
                  </p>
                  <button
                    onClick={() => {
                      if (confirm("Clear demo messages and restore samples?")) {
                        localStorage.removeItem("orbit.demo.1");
                        location.reload();
                      }
                    }}
                  >
                    Reset demo
                  </button>
                </>
              )}
              {
                <button onClick={exit}>
                  <LogOut />
                  {cloud ? "Sign out" : "Exit demo"}
                </button>
              }
            </>
          )}
        </Dialog>
      )}
      {toast && !modal && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}
function Form({
  label,
  value,
  action,
}: {
  label: string;
  value: string;
  action: (x: string) => void;
}) {
  const [s, S] = useState(value);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (s.trim()) action(s.trim());
      }}
    >
      <label>
        {label === "Join server" ? "Invite link or code" : "Name"}
        <input
          autoFocus
          value={s}
          onChange={(e) => S(e.target.value)}
          maxLength={
            label === "Join server" ? 500 : label.includes("channel") ? 32 : 45
          }
          required
        />
      </label>
      <button className="primary">{label}</button>
    </form>
  );
}
function Quick({
  rooms,
  label,
  nav,
}: {
  rooms: Room[];
  label: (r: Room) => string;
  nav: (id: string, ch: string) => void;
}) {
  const [q, Q] = useState("");
  return (
    <>
      <input
        autoFocus
        placeholder="Search servers & channels"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      {rooms.flatMap((r) =>
        r.channels
          .filter((c) =>
            (label(r) + " " + c).toLowerCase().includes(q.toLowerCase()),
          )
          .map((c) => (
            <button key={r.id + c} onClick={() => nav(r.id, c)}>
              <Hash />
              {c} · {label(r)}
            </button>
          )),
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
