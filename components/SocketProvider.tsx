"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { io, type Socket } from "socket.io-client";

interface SocketContextValue {
  connected: boolean;
  lastEvent: string | null;
  lastResult: { roundNo: number; result: string } | null;
}

const SocketContext = createContext<SocketContextValue>({
  connected: false,
  lastEvent: null,
  lastResult: null,
});

export function useSocket() {
  return useContext(SocketContext);
}

/**
 * Listens only to meaningful round/wallet events. Updates are coalesced into a
 * single router.refresh() so a busy game never floods a mobile browser.
 */
export function SocketProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const socketRef = useRef<Socket | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{ roundNo: number; result: string } | null>(null);

  useEffect(() => {
    const socket = io({
      path: "/socket.io",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 2000,
    });
    socketRef.current = socket;

    const scheduleRefresh = () => {
      if (document.visibilityState !== "visible") return;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (document.visibilityState === "visible") router.refresh();
      }, 900);
    };

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("round:new", () => {
      setLastEvent("round:new");
      scheduleRefresh();
    });
    socket.on("round:result", (payload: { roundNo: number; result: string }) => {
      setLastEvent("round:result");
      setLastResult(payload);
      scheduleRefresh();
    });
    socket.on("wallet:updated", scheduleRefresh);
    socket.on("config:updated", scheduleRefresh);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [router]);

  return (
    <SocketContext.Provider value={{ connected, lastEvent, lastResult }}>
      {children}
    </SocketContext.Provider>
  );
}
