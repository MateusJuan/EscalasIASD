import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useCores, useEstilos } from "../estilos/cores";

function nomeDoDia(data) {
  if (Number.isNaN(data.getTime())) return "Data indisponível";
  return data
    .toLocaleDateString("pt-BR", { weekday: "long" })
    .replace(/^./, (letra) => letra.toLocaleUpperCase("pt-BR"));
}

export default function TabelaEscalas({
  escalas = [],
  mostrarPessoa = true,
  onPressEscala,
  rolagemInterna = false,
  mensagemVazia = "Nenhuma escala encontrada.",
}) {
  const cores = useCores();
  const styles = useEstilos(estilosTabela);
  const colunas = mostrarPessoa
    ? [
        { chave: "diaData", titulo: "DIA / DATA", largura: "34%" },
        { chave: "ministerio", titulo: "MINISTÉRIO", largura: "33%" },
        { chave: "pessoa", titulo: "PESSOA ESCALADA", largura: "33%" },
      ]
    : [
        { chave: "diaData", titulo: "DIA / DATA", largura: "44%" },
        { chave: "ministerio", titulo: "MINISTÉRIO", largura: "56%" },
      ];
  const linhas = escalas.map((item, index) => {
    const data = item.data instanceof Date ? item.data : new Date(item.data);
    const dataValida = !Number.isNaN(data.getTime());
    const dataCompleta = dataValida ? data.toLocaleDateString("pt-BR") : "—";
    const Linha = onPressEscala ? TouchableOpacity : View;
    const linhaProps = onPressEscala
      ? {
          onPress: () => onPressEscala(item),
          activeOpacity: 0.78,
          accessibilityRole: "button",
          accessibilityLabel: `${nomeDoDia(data)}, ${dataCompleta}, ${item.ministerio || "ministério não informado"}, ${item.pessoa_nome || "pessoa não definida"}`,
        }
      : {};

    return (
      <Linha
        key={item.id || `${dataCompleta}-${item.pessoa_id || index}`}
        {...linhaProps}
        style={[styles.linha, index % 2 === 1 && styles.linhaAlternada]}
      >
        <View style={[styles.celula, { width: colunas[0].largura }]}>
          <Text style={styles.diaSemana}>{nomeDoDia(data)}</Text>
          <View style={styles.dataLinha}>
            <MaterialCommunityIcons name="calendar-month-outline" size={12} color={cores.IconesTema} />
            <Text style={styles.data}>{dataCompleta}</Text>
          </View>
        </View>
        <View style={[styles.celula, { width: colunas[1].largura }]}>
          <Text style={styles.valor}>{item.ministerio || "—"}</Text>
        </View>
        {mostrarPessoa && (
          <View style={[styles.celula, styles.celulaFinal, { width: colunas[2].largura }]}>
            <Text style={styles.valor}>{item.pessoa_nome || "—"}</Text>
          </View>
        )}
      </Linha>
    );
  });

  return (
    <View style={[styles.tabela, rolagemInterna && styles.tabelaExpandida]}>
      <View style={styles.cabecalho}>
        {colunas.map((coluna) => (
          <View key={coluna.chave} style={[styles.celulaCabecalho, { width: coluna.largura }]}>
            <Text style={styles.textoCabecalho}>{coluna.titulo}</Text>
          </View>
        ))}
      </View>

      {escalas.length === 0 ? (
        <View style={styles.estadoVazio}>
          <MaterialCommunityIcons name="calendar-blank-outline" size={22} color={cores.TextoSecundario} />
          <Text style={styles.textoVazio}>{mensagemVazia}</Text>
        </View>
      ) : (
        rolagemInterna ? (
          <ScrollView style={styles.listaExpandida} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {linhas}
          </ScrollView>
        ) : (
          <View>{linhas}</View>
        )
      )}
    </View>
  );
}

function estilosTabela(cores) {
  return {
    tabela: {
      width: "100%",
      overflow: "hidden",
      borderRadius: 15,
      borderWidth: 1,
      borderColor: cores.InputBorda,
      backgroundColor: cores.FundoCard,
    },
    tabelaExpandida: {
      flex: 1,
    },
    cabecalho: {
      flexDirection: "row",
      alignItems: "stretch",
      minHeight: 42,
      backgroundColor: cores.FundoTabela,
      borderBottomWidth: 1,
      borderBottomColor: cores.InputBorda,
    },
    celulaCabecalho: {
      justifyContent: "center",
      paddingHorizontal: 9,
      paddingVertical: 8,
    },
    textoCabecalho: {
      color: cores.IconesTema,
      fontSize: 9,
      lineHeight: 12,
      fontWeight: "800",
      letterSpacing: 0.25,
    },
    listaExpandida: {
      flex: 1,
    },
    linha: {
      flexDirection: "row",
      alignItems: "stretch",
      minHeight: 58,
      backgroundColor: cores.FundoCard,
      borderBottomWidth: 1,
      borderBottomColor: cores.InputBorda,
    },
    linhaAlternada: {
      backgroundColor: cores.FundoDeTela,
    },
    celula: {
      justifyContent: "center",
      alignItems: "flex-start",
      paddingHorizontal: 6,
      paddingVertical: 8,
      minWidth: 0,
    },
    celulaFinal: {
      paddingRight: 10,
    },
    diaSemana: {
      color: cores.TextoSecundario,
      fontSize: 9,
      lineHeight: 12,
      fontWeight: "600",
    },
    dataLinha: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      marginTop: 4,
    },
    data: {
      color: cores.Titulo,
      fontSize: 10,
      lineHeight: 13,
      fontWeight: "800",
      fontVariant: ["tabular-nums"],
    },
    valor: {
      color: cores.Titulo,
      fontSize: 11,
      lineHeight: 15,
      flexShrink: 1,
    },
    estadoVazio: {
      minHeight: 96,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 8,
      padding: 14,
    },
    textoVazio: {
      color: cores.TextoSecundario,
      fontSize: 12,
      lineHeight: 17,
      textAlign: "center",
      flexShrink: 1,
    },
  };
}
