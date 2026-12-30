import { Text, View, Animated, Easing, Linking, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRef, useEffect } from "react";
import UsuarioInferior from "../barras/usuarioinferior";
import { useCores, useEstilos } from "../estilos/cores";

export default function AgendaMensalUsuario({ navigation }) {
  const cores = useCores();
  const styles = useEstilos(estilosAtualizar);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const linkAPK =
    "https://github.com/MateusJuan/EscalasIASD/releases/download/V1.1/application-5a697761-d204-4f81-bca2-26a4ccefa696.apk";

  const baixarAPK = () => {
    Linking.openURL(linkAPK);
  };

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    ).start();
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cores.FundoDeTela }} edges={["top"]}>
      <View style={styles.container}>
        <View style={styles.card}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="update" size={30} color={cores.IconesPadrao} />
        </View>
        <Text style={styles.title}>Atualização disponível</Text>
        <Text style={styles.description}>Mantenha o aplicativo atualizado para continuar usando as escalas com segurança.</Text>
        <Animated.Text style={[styles.animText, { opacity: fadeAnim }]}>
          Versão do dia 07/01/2026
        </Animated.Text>

        <TouchableOpacity style={styles.button} onPress={baixarAPK}>
          <Text style={styles.buttonText}>Baixar APK</Text>
        </TouchableOpacity>
        </View>
      </View>
      <UsuarioInferior navigation={navigation} />
    </SafeAreaView>
  );
}

function estilosAtualizar(cores) {
  return {
    container: {
      flex: 1,
      backgroundColor: cores.FundoDeTela,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 30,
    },
    card: {
      width: "100%",
      maxWidth: 420,
      alignItems: "center",
      padding: 26,
      borderRadius: 22,
      backgroundColor: cores.FundoCard,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
    },
    iconCircle: {
      width: 62,
      height: 62,
      borderRadius: 31,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: cores.Barras,
      marginBottom: 18,
    },
    title: {
      fontSize: 23,
      fontWeight: "bold",
      color: cores.Titulo,
      marginBottom: 10,
      textAlign: "center",
    },
    description: {
      color: cores.TextoSecundario,
      fontSize: 14,
      lineHeight: 20,
      textAlign: "center",
      marginBottom: 16,
    },
    animText: {
      fontSize: 16,
      fontWeight: "600",
      color: cores.BotaoPadrao,
      marginBottom: 22,
    },
    button: {
      backgroundColor: cores.BotaoPadrao,
      minHeight: 50,
      paddingVertical: 13,
      paddingHorizontal: 25,
      borderRadius: 14,
      elevation: 2,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
    },
    buttonText: {
      color: cores.BotaoTexto,
      fontSize: 16,
      fontWeight: "600",
    },
  };
}
