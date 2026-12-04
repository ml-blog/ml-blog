// 다른 사람의 위치를 주고받는다.
// - 기본: BroadcastChannel (같은 브라우저의 다른 탭끼리)
// - Supabase 주소/키가 설정돼 있으면: Supabase Realtime 으로 모든 접속자끼리
export type PeerState = {
  id: string;
  name: string;
  look: import("./avatar").Look;
  // "town" | "library" | "exp" | "lab:<참여자 id>"
  scene?: string;
  sit?: boolean;
  x: number;
  y: number;
  dir: number;
  moving: boolean;
  emote?: string;
  emoteAt?: number;
  leave?: boolean;
};

export type Presence = {
  mode: "local" | "online";
  send: (s: PeerState) => void;
  close: () => void;
};

export async function connectPresence(
  cfg: { supabaseUrl?: string; supabaseKey?: string },
  onState: (s: PeerState) => void,
): Promise<Presence> {
  if (cfg.supabaseUrl && cfg.supabaseKey) {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const client = createClient(cfg.supabaseUrl, cfg.supabaseKey);
      const ch = client.channel("ml-blog-town", { config: { broadcast: { self: false } } });
      ch.on("broadcast", { event: "state" }, ({ payload }) => onState(payload as PeerState));
      await new Promise<void>((resolve) => ch.subscribe(() => resolve()));
      return {
        mode: "online",
        send: (s) => void ch.send({ type: "broadcast", event: "state", payload: s }),
        close: () => {
          void client.removeChannel(ch);
        },
      };
    } catch (e) {
      console.warn("[town] Supabase 연결 실패, 탭 간 모드로 동작합니다", e);
    }
  }
  const bc = new BroadcastChannel("ml-blog-town");
  bc.onmessage = (e) => onState(e.data as PeerState);
  return {
    mode: "local",
    send: (s) => bc.postMessage(s),
    close: () => bc.close(),
  };
}
