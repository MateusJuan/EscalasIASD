import { useEffect, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigationState } from "@react-navigation/native";
import { usuarioEscaladoHoje } from "../utils/escaladoHoje";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";

export default function UsuarioInferior({ navigation, route }) {
  const cores = useCores();
  const styles = useEstilos(estilosBarra);
  const rotaAtiva = useNavigationState((state) => state.routes[state.index]?.name);
  const user = route?.params?.user;
  const [mostrarPrograma, setMostrarPrograma] = useState(false);
  useRealtimeEvents({
    onEscalasAlteradas: () => {
      usuarioEscaladoHoje().then((escalado) => setMostrarPrograma(!!escalado));
    },
  });

  const itemStyle = (rota) => [
    styles.footerItem,
    rotaAtiva === rota && styles.footerItemAtivo,
  ];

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
    <View style={styles.footer}>
      <TouchableOpacity
        style={itemStyle("InicioUsuario")}
        onPress={() => navigation.navigate("InicioUsuario")}
      >
        <MaterialIcons name="home" size={24} color={cores.IconesPadrao} />
        <Text style={styles.footerText}>Início</Text>
      </TouchableOpacity>

      {mostrarPrograma && (
        <TouchableOpacity
          style={itemStyle("ProgramaCulto")}
          onPress={() => navigation.navigate("ProgramaCulto", { user })}
        >
          <MaterialIcons name="list-alt" size={24} color={cores.IconesPadrao} />
          <Text style={styles.footerText}>Programa do Culto</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={itemStyle("AgendaMensalUsuario")}
        onPress={() => navigation.navigate("AgendaMensalUsuario")}
      >
        <MaterialIcons name="calendar-month" size={24} color={cores.IconesPadrao} />
        <Text style={styles.footerText}>Escalas do Mês</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={itemStyle("Perfil")}
        onPress={() => navigation.navigate("Perfil")}
      >
        <MaterialIcons name="person" size={24} color={cores.IconesPadrao} />
        <Text style={styles.footerText}>Perfil</Text>
      </TouchableOpacity>
    </View>
  );
}

function estilosBarra(cores) {
  return {
    footer: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      height: 78,
      backgroundColor: cores.Barras,
      flexDirection: "row",
      justifyContent: "space-around",
      alignItems: "center",
      borderTopLeftRadius: 22,
      borderTopRightRadius: 22,
      paddingHorizontal: 5,
      paddingTop: 5,
      elevation: 12,
    },
    footerItem: {
      alignItems: "center",
      justifyContent: "center",
      width: "24%",
      minHeight: 58,
      borderRadius: 14,
      paddingHorizontal: 3,
    },
    footerItemAtivo: {
      backgroundColor: cores.BotaoPadrao,
    },
    footerText: {
      color: cores.IconesPadrao,
      fontSize: 10,
      textAlign: "center",
      marginTop: 3,
    },
  };
}
