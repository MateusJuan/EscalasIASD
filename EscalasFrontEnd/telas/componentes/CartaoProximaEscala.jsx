import { Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useCores, useEstilos } from "../estilos/cores";

export default function CartaoProximaEscala({ escala }) {
  const cores = useCores();
  const styles = useEstilos(estilosCartao);
  const data = escala?.data instanceof Date ? escala.data : null;

  const dia = data ? String(data.getDate()).padStart(2, "0") : "—";
  const mes = data
    ? data.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase()
    : "";
  const diaSemana = data
    ? data.toLocaleDateString("pt-BR", { weekday: "long" }).replace(/^./, (letra) => letra.toLocaleUpperCase("pt-BR"))
    : "";
  const dataCompleta = data ? data.toLocaleDateString("pt-BR") : "";

  return (
    <View style={styles.cartao}>
      <View style={styles.dataBadge}>
        {data ? (
          <>
            <Text style={styles.dia}>{dia}</Text>
            <Text style={styles.mes}>{mes}</Text>
          </>
        ) : (
          <MaterialCommunityIcons name="calendar-blank-outline" size={28} color={cores.Titulo} />
        )}
      </View>

      <View style={styles.conteudo}>
        <View style={styles.rotuloLinha}>
          <MaterialCommunityIcons name="calendar-star" size={17} color={cores.Subtitulo} />
          <Text style={styles.rotulo}>PRÓXIMA ESCALA</Text>
        </View>
        {escala ? (
          <View style={styles.ministerioLinha}>
            <MaterialCommunityIcons name="church" size={18} color={cores.IconesPadrao} />
            <Text style={styles.ministerio}>{escala.ministerio || "Ministério não definido"}</Text>
          </View>
        ) : (
          <Text style={styles.ministerio}>Nenhuma escala próxima</Text>
        )}

        {escala ? (
          <View style={styles.detalhes}>
            <View style={styles.detalhe}>
              <MaterialCommunityIcons name="account-outline" size={17} color={cores.Subtitulo} />
              <Text style={styles.detalheTexto}>{escala.pessoa_nome || "Pessoa não definida"}</Text>
            </View>
            <View style={styles.detalhe}>
              <MaterialCommunityIcons name="calendar-week" size={17} color={cores.Subtitulo} />
              <Text style={styles.detalheTexto}>{diaSemana} · {dataCompleta}</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.vazio}>Os detalhes aparecem aqui quando houver uma nova escala.</Text>
        )}
      </View>
    </View>
  );
}

function estilosCartao(cores) {
  return {
    cartao: {
      flexDirection: "row",
      alignItems: "center",
      width: "100%",
      gap: 14,
      padding: 16,
      borderRadius: 20,
      backgroundColor: cores.Barras,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
    },
    dataBadge: {
      width: 66,
      minHeight: 72,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 16,
      backgroundColor: cores.FundoTabela,
    },
    dia: {
      color: cores.Titulo,
      fontSize: 25,
      lineHeight: 29,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    mes: {
      color: cores.TextoSecundario,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 0.7,
      marginTop: 2,
    },
    conteudo: {
      flex: 1,
      minWidth: 0,
    },
    rotuloLinha: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    rotulo: {
      color: cores.Subtitulo,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 0.8,
    },
    ministerio: {
      flex: 1,
      color: cores.IconesPadrao,
      fontSize: 16,
      fontWeight: "700",
      flexWrap: "wrap",
    },
    ministerioLinha: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 7,
      marginTop: 5,
    },
    detalhes: {
      gap: 5,
      marginTop: 9,
    },
    detalhe: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 7,
    },
    detalheTexto: {
      flex: 1,
      color: cores.Subtitulo,
      fontSize: 12,
      lineHeight: 17,
    },
    vazio: {
      color: cores.Subtitulo,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 5,
    },
  };
}
