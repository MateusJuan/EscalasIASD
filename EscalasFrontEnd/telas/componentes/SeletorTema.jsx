import { Text, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useCores, useEstilos, useTema } from "../estilos/cores";

const opcoes = [
  { valor: "claro", rotulo: "Claro", icone: "white-balance-sunny" },
  { valor: "escuro", rotulo: "Escuro", icone: "weather-night" },
  { valor: "sistema", rotulo: "Padrão do dispositivo", icone: "theme-light-dark" },
];

export default function SeletorTema() {
  const cores = useCores();
  const styles = useEstilos(estilosSeletor);
  const { preferenciaTema, setTemaPreferido } = useTema();

  return (
    <View style={styles.card}>
      <View style={styles.cabecalho}>
        <View style={styles.iconeCabecalho}>
          <MaterialCommunityIcons name="theme-light-dark" size={21} color={cores.IconesTema} />
        </View>
        <View style={styles.textosCabecalho}>
          <Text style={styles.titulo}>Tema do aplicativo</Text>
          <Text style={styles.descricao}>Escolha como o EscalasIASD aparece</Text>
        </View>
      </View>

      <View style={styles.opcoes}>
        {opcoes.map((opcao) => {
          const selecionada = preferenciaTema === opcao.valor;
          return (
            <TouchableOpacity
              key={opcao.valor}
              style={[styles.opcao, selecionada && styles.opcaoSelecionada]}
              onPress={() => setTemaPreferido(opcao.valor)}
              accessibilityRole="button"
              accessibilityLabel={`Tema ${opcao.rotulo}`}
              accessibilityState={{ selected: selecionada }}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name={opcao.icone}
                size={18}
                color={selecionada ? cores.BotaoTexto : cores.IconesTema}
              />
              <Text style={[styles.textoOpcao, selecionada && styles.textoOpcaoSelecionada]}>
                {opcao.rotulo}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function estilosSeletor(cores) {
  return {
    card: {
      width: "100%",
      padding: 14,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: cores.InputBorda,
      backgroundColor: cores.FundoCard,
      marginBottom: 14,
    },
    cabecalho: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      marginBottom: 13,
    },
    iconeCabecalho: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: cores.FundoTabela,
    },
    textosCabecalho: {
      flex: 1,
      minWidth: 0,
    },
    titulo: {
      color: cores.Titulo,
      fontSize: 15,
      fontWeight: "800",
    },
    descricao: {
      color: cores.TextoSecundario,
      fontSize: 11,
      lineHeight: 15,
      marginTop: 2,
    },
    opcoes: {
      flexDirection: "row",
      gap: 7,
    },
    opcao: {
      flex: 1,
      minWidth: 0,
      minHeight: 64,
      alignItems: "center",
      justifyContent: "center",
      gap: 3,
      paddingHorizontal: 3,
      paddingVertical: 7,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: cores.InputBorda,
      backgroundColor: cores.FundoDeTela,
    },
    opcaoSelecionada: {
      borderColor: cores.BotaoPadrao,
      backgroundColor: cores.BotaoPadrao,
    },
    textoOpcao: {
      color: cores.Texto,
      fontSize: 9,
      lineHeight: 12,
      fontWeight: "700",
      textAlign: "center",
    },
    textoOpcaoSelecionada: {
      color: cores.BotaoTexto,
    },
  };
}
