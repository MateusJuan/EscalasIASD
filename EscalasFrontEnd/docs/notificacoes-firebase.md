# Notificações push pelo Firebase

O app Android usa `expo-notifications` para pedir permissão e obter o token nativo do FCM. O servidor envia diretamente pelo Firebase Admin SDK; o Expo Push Service não participa do envio.

## Configuração do Firebase Android

1. No Firebase Console, crie ou selecione um projeto e cadastre um app Android com o ID `com.matewx_j.EscalasFrontEnd`.
2. Baixe o arquivo `google-services.json` e coloque-o na pasta `EscalasFrontEnd`, ao lado de `app.json`. O `app.config.js` detecta esse arquivo automaticamente.
3. Em **Configurações do projeto → Cloud Messaging**, habilite a API Firebase Cloud Messaging HTTP v1.
4. Gere uma chave de conta de serviço em **Configurações do projeto → Contas de serviço**. Essa chave é privada: não a coloque no Git nem no app.
5. No Render, adicione a variável secreta `FIREBASE_SERVICE_ACCOUNT` com o conteúdo JSON completo da chave de conta de serviço. O projeto Firebase dessa chave deve ser o mesmo do `google-services.json`.
6. Publique o servidor e gere novos builds Android. A configuração nativa do Firebase não entra em builds já instalados nem em atualizações OTA.

## Gerar APK e AAB

No terminal, entre em `EscalasIASD/EscalasFrontEnd` e execute:

```bash
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform android --profile production
```

O perfil `preview` gera um APK para instalação direta e teste. O perfil `production` gera um AAB para a Google Play. Ambos usam o mesmo `google-services.json`; o EAS incrementa o `versionCode` remoto em cada build para evitar números repetidos.

## Como o token é salvo

O app salva o token FCM no aparelho e envia ao servidor no login. Se o usuário já estiver autenticado quando o token for atualizado, o app sincroniza pelo endpoint protegido `/api/me/push-token`. Para evitar uma migração do banco agora, o servidor guarda esse token na coluna existente `usuarios.expo_push_token`; a coluna passa a conter um token FCM nativo, não um Expo Push Token.

O servidor usa `firebase-admin` e requer Node.js 22 ou mais recente. Depois do deploy, instale o novo build em um aparelho Android físico, aceite notificações e crie uma escala para essa conta. O servidor retorna `notificationSent: true` quando o Firebase aceita a mensagem. Em Expo Go ou em emuladores sem serviços Google, o token FCM nativo não fica disponível.

Esta configuração direta cobre Android. Notificações iOS precisam de configuração própria de APNs/Firebase e não usam o token FCM Android.
