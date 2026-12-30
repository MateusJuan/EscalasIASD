import { useEffect, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usuarioEscaladoHoje } from "../utils/escaladoHoje";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";

export default function UsuarioInferior({ navigation, route }) {
  const cores = useCores();
  const styles = useEstilos(estilosBarra);
  const insets = useSafeAreaInsets();
  const user = route?.params?.user;
  const [mostrarPrograma, setMostrarPrograma] = useState(false);
  useRealtimeEvents({
    onEscalasAlteradas: () => {
      usuarioEscaladoHoje().then((escalado) => setMostrarPrograma(!!escalado));
    },
  });

  useEffect(() => {
    let ativo = true;
    usuarioEscaladoHoje().then((escalado) => {
      if (ativo) setMostrarPrograma(!!escalado);
    });
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <View style={[styles.footer, { paddingBottom: insets.bottom, height: 68 + insets.bottom }]}>
      <TouchableOpacity
        style={styles.footerItem}
        onPress={() => navigation.navigate("InicioUsuario")}
      >
        <MaterialCommunityIcons name="home-outline" size={24} color={cores.IconesPadrao} />
        <Text style={styles.footerText}>Início</Text>
      </TouchableOpacity>

      {mostrarPrograma && (
        <TouchableOpacity
          style={styles.footerItem}
          onPress={() => navigation.navigate("ProgramaCulto", { user })}
        >
          <MaterialCommunityIcons name="playlist-music-outline" size={26} color={cores.IconesPadrao} />
          <Text style={styles.footerText}>Programa do Culto</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.footerItem}
        onPress={() => navigation.navigate("AgendaMensalUsuario")}
      >
        <MaterialCommunityIcons name="calendar-month-outline" size={24} color={cores.IconesPadrao} />
        <Text style={styles.footerText}>Escalas do Mês</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.footerItem}
        onPress={() => navigation.navigate("Perfil")}
      >
        <MaterialCommunityIcons name="account-circle-outline" size={24} color={cores.IconesPadrao} />
        <Text style={styles.footerText}>Perfil</Text>
      </TouchableOpacity>
    </View>
  );
}

function estilosBarra(cores) {
  return {
    footer: {
      width: "100%",
      backgroundColor: cores.Barras,
      flexDirection: "row",
      justifyContent: "space-evenly",
      alignItems: "center",
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      paddingTop: 7,
      paddingHorizontal: 4,
      overflow: "hidden",
    },
    footerItem: {
      flex: 1,
      minWidth: 0,
      minHeight: 52,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 2,
    },
    footerText: {
      color: cores.IconesPadrao,
      fontSize: 10,
      lineHeight: 13,
      textAlign: "center",
      marginTop: 2,
      flexShrink: 1,
    },
  };
}
