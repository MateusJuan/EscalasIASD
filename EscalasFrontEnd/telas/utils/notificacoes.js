import { Platform } from "react-native";
import * as Device from "expo-device";
import { isRunningInExpoGo } from "expo";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = "https://agendas-escalas-iasd-backend.onrender.com";
const TOKEN_STORAGE_KEY = "fcm_token";
let registroPushEmAndamento = null;

function getNotifications() {
  return require("expo-notifications");
}

export function configurarHandler() {
  const Notifications = getNotifications();
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function sincronizarTokenComServidor(fcmToken) {
  const authToken = await AsyncStorage.getItem("token");
  if (!authToken) return;

  const response = await fetch(`${API_URL}/api/me/push-token`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ fcm_token: fcmToken }),
  });

  if (!response.ok) {
    throw new Error(`Servidor recusou o token FCM (${response.status}).`);
  }
}

export function registrarPush() {
  if (!registroPushEmAndamento) {
    registroPushEmAndamento = registrarPushInterno().finally(() => {
      registroPushEmAndamento = null;
    });
  }
  return registroPushEmAndamento;
}

async function registrarPushInterno() {
  if (isRunningInExpoGo() || Platform.OS !== "android" || !Device.isDevice) return null;

  const Notifications = getNotifications();

  await Notifications.setNotificationChannelAsync("default", {
    name: "Escalas",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#FF231F7C",
    sound: "default",
  });

  const { status: statusExistente } = await Notifications.getPermissionsAsync();
  let statusFinal = statusExistente;
  if (statusExistente !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    statusFinal = status;
  }

  if (statusFinal !== "granted") {
    console.warn("Permissão de notificações não concedida.");
    return null;
  }

  // Android retorna aqui o token nativo do Firebase Cloud Messaging.
  const { data: fcmToken } = await Notifications.getDevicePushTokenAsync();
  if (!fcmToken || typeof fcmToken !== "string") {
    throw new Error("O Android não retornou um token FCM válido.");
  }

  await AsyncStorage.setItem(TOKEN_STORAGE_KEY, fcmToken);
  // A conta pode ainda não estar autenticada durante a inicialização.
  try {
    await sincronizarTokenComServidor(fcmToken);
  } catch (error) {
    console.warn("Token FCM salvo no aparelho; sincronização será repetida no login:", error.message);
  }

  return fcmToken;
}

export async function notificarNovaEscala(escala) {
  const Notifications = getNotifications();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "📅 Nova escala criada",
      body: `${escala.ministerio} - ${escala.pessoa_nome}`,
    },
    trigger: null,
  });
}
