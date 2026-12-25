import { useState, useEffect, useRef } from "react";
import { api, uid } from "./data";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  PhoneOff,
  Headphones,
} from "lucide-react";
type Meta = {
  key: string;
  user: string;
  voice: string;
  typing: string;
  stamp: number;
  mute: boolean;
};
type Peer = { pc: RTCPeerConnection; stream: MediaStream; video: RTCRtpSender };
const iceServers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
const env = import.meta.env;
if (env.VITE_TURN_URL)
  iceServers.push({
    urls: env.VITE_TURN_URL,
    username: env.VITE_TURN_USERNAME,
    credential: env.VITE_TURN_PASSWORD,
  });
export function useLive(
  room: string,
  user: string,
  cloud: boolean,
  error: (s: string) => void,
) {
  const [members, M] = useState<Meta[]>([]),
    [voice, V] = useState(""),
    [mute, B] = useState(false),
    [deaf, D] = useState(false),
    [video, C] = useState(""),
    [remote, R] = useState<Record<string, MediaStream>>({}),
    [connected, K] = useState(false);
  const audio = useRef<MediaStream | null>(null),
    camera = useRef<MediaStream | null>(null),
    meta = useRef<Meta>({
      key: uid(),
      user,
      voice: "",
      typing: "",
      stamp: 0,
      mute: false,
    }),
    peers = useRef(new Map<string, Peer>()),
    track = useRef(() => {}),
    send = useRef<(p: any) => void>(() => {}),
    ticket = useRef(0);
  function close(k: string) {
    const peer = peers.current.get(k);
    peers.current.delete(k);
    peer?.pc.close();
    R((x) => {
      const copy = { ...x };
      delete copy[k];
      return copy;
    });
  }
  function leave() {
    ticket.current++;
    meta.current.voice = "";
    V("");
    B(false);
    D(false);
    C("");
    meta.current.mute = false;
    for (const stream of [audio, camera]) {
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    }
    for (const k of peers.current.keys()) close(k);
    track.current();
  }
  async function join(name: string) {
    leave();
    const id = ticket.current;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== ticket.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      audio.current = s;
      meta.current.voice = name;
      V(name);
      track.current();
    } catch {
      error(
        "Microphone unavailable. Allow microphone access on HTTPS or localhost.",
      );
    }
  }
  async function share(kind: string) {
    const id = ticket.current;
    try {
      const next =
        kind === ""
          ? null
          : kind === "camera"
            ? await navigator.mediaDevices.getUserMedia({ video: true })
            : await navigator.mediaDevices.getDisplayMedia({ video: true });
      if (id !== ticket.current) {
        next?.getTracks().forEach((t) => t.stop());
        return;
      }
      camera.current?.getTracks().forEach((t) => t.stop());
      camera.current = next;
      const video = next?.getVideoTracks()[0];
      if (video)
        video.onended = () => {
          if (next === camera.current) share("");
        };
      C(kind);
      await Promise.all(
        [...peers.current.values()].map((x) =>
          x.video.replaceTrack(video || null),
        ),
      );
    } catch {
      error(
        "Video capture or sharing is unavailable. Check device permissions.",
      );
    }
  }
  useEffect(() => {
    if (!room) return;
    let active = true,
      ready = false;
    const own = (meta.current = {
      key: uid(),
      user,
      voice: "",
      typing: "",
      stamp: 0,
      mute: false,
    });
    const clients = new Map<string, Meta>();
    const waiting = new Map<string, RTCIceCandidateInit[]>();
    async function flush(key: string, pc: RTCPeerConnection) {
      for (const ice of waiting.get(key) || []) await pc.addIceCandidate(ice);
      waiting.delete(key);
    }
    function sync(rows: Meta[]) {
      if (!active) return;
      M(rows);
      clients.clear();
      rows.forEach((x) => clients.set(x.key, x));
      for (const k of peers.current.keys())
        if (!own.voice || clients.get(k)?.voice !== own.voice) close(k);
      for (const x of rows)
        if (
          own.voice &&
          x.voice === own.voice &&
          own.key < x.key &&
          !peers.current.has(x.key)
        )
          connect(x.key, true).catch(() =>
            error("Could not connect to a participant."),
          );
    }
    async function connect(key: string, offer: boolean) {
      if (!audio.current || !active) return;
      const pc = new RTCPeerConnection({ iceServers: cloud ? iceServers : [] }),
        stream = new MediaStream();
      pc.addTrack(audio.current.getAudioTracks()[0], audio.current);
      const v = pc.addTransceiver("video", { direction: "sendrecv" });
      peers.current.set(key, { pc, stream, video: v.sender });
      pc.ontrack = (e) => {
        stream.addTrack(e.track);
        R((x) => ({ ...x, [key]: new MediaStream(stream.getTracks()) }));
      };
      setTimeout(() => {
        if (
          peers.current.get(key)?.pc === pc &&
          pc.connectionState !== "connected"
        )
          error(
            "Call has no media connection. Try another network or configure TURN.",
          );
      }, 15000);
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed")
          error(
            "Peer connection failed. Check your network or TURN configuration.",
          );
      };
      pc.onicecandidate = (e) => {
        if (e.candidate && active)
          send.current({ to: key, from: own.key, ice: e.candidate.toJSON() });
      };
      if (camera.current)
        await v.sender.replaceTrack(camera.current.getVideoTracks()[0]);
      if (offer) {
        await pc.setLocalDescription(await pc.createOffer());
        send.current({
          to: key,
          from: own.key,
          sdp: pc.localDescription!.toJSON(),
        });
      }
      return pc;
    }
    async function signal(p: any) {
      if (
        !active ||
        !own.voice ||
        p?.to !== own.key ||
        clients.get(p.from)?.voice !== own.voice
      )
        return;
      try {
        if (p.ice) {
          const pc = peers.current.get(p.from)?.pc;
          if (pc?.remoteDescription) await pc.addIceCandidate(p.ice);
          else
            waiting.set(p.from, [
              ...(waiting.get(p.from) || []).slice(-30),
              p.ice,
            ]);
          return;
        }
        if (p.sdp.type === "offer" && p.from < own.key) {
          close(p.from);
          const pc = await connect(p.from, false);
          if (pc) {
            await pc.setRemoteDescription(p.sdp);
            await pc.setLocalDescription(await pc.createAnswer());
            send.current({
              to: p.from,
              from: own.key,
              sdp: pc.localDescription!.toJSON(),
            });
            await flush(p.from, pc);
          }
        } else if (p.sdp.type === "answer") {
          const pc = peers.current.get(p.from)?.pc;
          if (pc?.signalingState === "have-local-offer") {
            await pc.setRemoteDescription(p.sdp);
            await flush(p.from, pc);
          }
        }
      } catch {
        if (active) error("Call interrupted. Rejoin the voice channel.");
      }
    }
    let cleanup = () => {};
    if (cloud) {
      const seen = new Set<string>();
      let inflight = false,
        again = false;
      async function pulse() {
        if (!active) return;
        if (inflight) {
          again = true;
          return;
        }
        inflight = true;
        try {
          const res = await api("pulse", { room, ...own });
          if (!active) return;
          K(true);
          sync(res.members);
          for (const e of res.events) {
            if (!seen.has(e._id)) {
              seen.add(e._id);
              await signal(e);
            }
          }
        } catch {
          if (active) K(false);
        } finally {
          inflight = false;
          if (again) {
            again = false;
            void pulse();
          }
        }
      }
      track.current = pulse;
      send.current = (p) => {
        api("signal", { room, key: own.key, ...p }).catch(() =>
          error("Call negotiation failed. Rejoin the room."),
        );
      };
      let last = 0;
      const poll = setInterval(() => {
        if (Date.now() - last >= (own.voice ? 900 : 3500)) {
          last = Date.now();
          void pulse();
        }
      }, 500);
      void pulse();
      cleanup = () => {
        clearInterval(poll);
        api("offline", { room, key: own.key }).catch(() => {});
      };
    } else if ("BroadcastChannel" in window) {
      const c = new BroadcastChannel("orbit-" + room),
        known = new Map<string, Meta>();
      track.current = () => {
        c.postMessage({ who: own });
        known.set(own.key, { ...own });
        sync([...known.values()]);
      };
      send.current = (p) => c.postMessage({ signal: p });
      c.onmessage = (e) => {
        const { who, bye, hello, signal: s } = e.data;
        if (s) return signal(s);
        if (hello) return track.current();
        if (who) known.set(who.key, who);
        if (bye) known.delete(bye);
        sync([...known.values()]);
      };
      c.postMessage({ hello: true });
      track.current();
      K(true);
      const goodbye = () => c.postMessage({ bye: own.key });
      window.addEventListener("pagehide", goodbye);
      cleanup = () => {
        window.removeEventListener("pagehide", goodbye);
        goodbye();
        c.close();
      };
    }
    const tick = setInterval(() => {
      if (own.typing && Date.now() - own.stamp > 2600) {
        own.typing = "";
        track.current();
      }
    }, 1000);
    return () => {
      active = false;
      clearInterval(tick);
      track.current = () => {};
      leave();
      cleanup();
      M([]);
      K(false);
    };
  }, [room, user, cloud]);
  function toggle() {
    if (audio.current) {
      audio.current.getAudioTracks().forEach((t) => (t.enabled = mute));
      meta.current.mute = !mute;
      B(!mute);
      track.current();
    }
  }
  function type(channel: string) {
    const m = meta.current;
    const change = m.typing !== channel;
    m.typing = channel;
    m.stamp = Date.now();
    if (change) track.current();
  }
  return {
    members,
    voice,
    mute,
    deaf,
    video,
    remote,
    connected,
    join,
    leave,
    toggle,
    type,
    own: meta.current.key,
    controls: voice && (
      <section className="call">
        <b>● {voice}</b>
        <button title="Microphone" onClick={toggle}>
          {mute ? <MicOff /> : <Mic />}
        </button>
        <button
          title="Deafen"
          className={deaf ? "hot" : ""}
          onClick={() => D(!deaf)}
        >
          <Headphones />
        </button>
        <button
          title="Camera"
          onClick={() => share(video === "camera" ? "" : "camera")}
        >
          {video === "camera" ? <VideoOff /> : <Video />}
        </button>
        <button
          title="Share screen"
          className={video === "screen" ? "hot" : ""}
          onClick={() => share(video === "screen" ? "" : "screen")}
        >
          <ScreenShare />
        </button>
        <button title="Disconnect" className="danger" onClick={leave}>
          <PhoneOff />
        </button>
      </section>
    ),
    tiles: voice && (
      <div className="tiles">
        {camera.current && <Tile stream={camera.current} muted />}
        {Object.entries(remote).map(([id, s]) => (
          <Tile key={id} stream={s} muted={deaf} />
        ))}
      </div>
    ),
  };
}
function Tile({ stream, muted }: { stream: MediaStream; muted: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return <video ref={ref} muted={muted} autoPlay playsInline controls />;
}
