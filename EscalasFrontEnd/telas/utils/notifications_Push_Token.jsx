import { registrarPush } from "./notificacoes";

export async function obterFcmToken() {
  return registrarPush();
}

// Alias mantido para telas antigas que ainda importam o nome anterior.
export const obterExpoPushToken = obterFcmToken;
