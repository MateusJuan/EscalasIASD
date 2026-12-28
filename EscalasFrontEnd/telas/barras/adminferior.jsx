import { View, Text, TouchableOpacity } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useNavigationState } from "@react-navigation/native";
import { useCores, useEstilos } from "../estilos/cores";

export default function UsuarioInferior({ navigation, route }) {
  const cores = useCores();
  const styles = useEstilos(estilosBarra);
  const rotaAtiva = useNavigationState((state) => state.routes[state.index]?.name);
  const user = route?.params?.user;

  const itemStyle = (rota) => [
    styles.footerItem,
    rotaAtiva === rota && styles.footerItemAtivo,
  ];

  return (
    <View style={styles.footer}>
      <TouchableOpacity
        style={itemStyle("InicioAdm")}
        onPress={() => navigation.navigate("InicioAdm")}
      >
        <MaterialIcons name="home" size={24} color={cores.IconesPadrao} />
        <Text style={styles.footerText}>Início</Text>
      </TouchableOpacity>
        <TouchableOpacity
          style={itemStyle("ProgramaCultoAdm")}
          onPress={() => navigation.navigate("ProgramaCultoAdm", { user })}
        >
          <MaterialIcons name="list-alt" size={24} color={cores.IconesPadrao} />
          <Text style={styles.footerText}>Programa do Culto</Text>
        </TouchableOpacity>

      <TouchableOpacity
        style={itemStyle("AgendaMensalAdm")}
        onPress={() => navigation.navigate("AgendaMensalAdm")}
      >
        <MaterialIcons name="calendar-month" size={24} color={cores.IconesPadrao} />
        <Text style={styles.footerText}>Agenda Mensal</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={itemStyle("PerfilAdmin")}
        onPress={() => navigation.navigate("PerfilAdmin")}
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
