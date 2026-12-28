import { useEffect, useRef } from "react";
import { useIsFocused } from "@react-navigation/native";
import { io } from "socket.io-client";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SOCKET_URL = "https://agendas-escalas-iasd-backend.onrender.com";

export function useRealtimeEvents(callbacks) {
  const estaVisivel = useIsFocused();
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    if (!estaVisivel) return undefined;

    let socket;
    let ativo = true;
    AsyncStorage.getItem("token").then((token) => {
      if (!ativo || !token) return;
      socket = io(SOCKET_URL, {
        transports: ["websocket"],
        auth: { token },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 10000,
      });
      socket.on("connect", () => {
        callbacksRef.current?.onEscalasAlteradas?.({ reconectado: true });
        callbacksRef.current?.onProgramasAlterados?.({ reconectado: true });
      });
      socket.on("escalas:alteradas", (evento) => {
        callbacksRef.current?.onEscalasAlteradas?.(evento);
      });
      socket.on("programas:alterados", (evento) => {
        callbacksRef.current?.onProgramasAlterados?.(evento);
      });
    }).catch(() => {});

    return () => {
      ativo = false;
      socket?.disconnect();
    };
  }, [estaVisivel]);
}
