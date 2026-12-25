import { useEffect, useState, useRef, useCallback } from "react";
import { api as rpc, empty, local, seed, type Data, type Post } from "./data";
const key = "orbit.demo.1";
function read() {
  const raw = localStorage.getItem(key);
  if (raw) return JSON.parse(raw) as Data;
  const d = seed();
  localStorage.setItem(key, JSON.stringify(d));
  return d;
}
export function useStore(
  user: string,
  cloud: boolean,
  room: string,
  channel: string,
  err: (s: string) => void,
) {
  const [d, T] = useState<Data>(() => (cloud ? empty : read())),
    seq = useRef(0),
    [loaded, L] = useState(!cloud);
  const refresh = useCallback(async () => {
    const s = ++seq.current;
    try {
      if (!cloud) {
        T(read());
        return;
      }
      const snapshot = await rpc("sync", { room: room || undefined, channel });
      if (seq.current === s) {
        T(snapshot);
        L(true);
      }
    } catch (e) {
      err((e as Error).message);
    }
  }, [cloud, room, channel]);
  useEffect(() => {
    refresh();
    if (!cloud) {
      const f = (e: StorageEvent) => {
        if (e.key === key) refresh();
      };
      window.addEventListener("storage", f);
      return () => window.removeEventListener("storage", f);
    }
    let inFlight = false;
    const i = setInterval(async () => {
      if (!inFlight && !document.hidden) {
        inFlight = true;
        try {
          await refresh();
        } finally {
          inFlight = false;
        }
      }
    }, 2200);
    window.addEventListener("focus", refresh);
    return () => {
      seq.current++;
      clearInterval(i);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);
  async function run(
    op: string,
    args: Record<string, unknown> = {},
  ): Promise<string | null> {
    const payload = { room: room || undefined, channel, ...args };
    try {
      if (cloud) {
        const res = await rpc(op, payload);
        await refresh();
        return res?.id || "";
      }
      const next = read(),
        id = local(next, op, payload, user);
      localStorage.setItem(key, JSON.stringify(next));
      T(next);
      return id;
    } catch (e) {
      err((e as Error).message);
      return null;
    }
  }
  async function older(before: string): Promise<Post[]> {
    try {
      return await rpc("history", { room, channel, before });
    } catch (e) {
      err((e as Error).message);
      return [];
    }
  }
  return { d, run, loaded, older };
}
