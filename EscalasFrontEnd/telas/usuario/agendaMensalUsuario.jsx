import {
  Text,
  View,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useEffect as useEf, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRealtimeEvents } from "../utils/realtime";
import UsuarioInferior from "../barras/usuarioinferior";
import CartaoProximaEscala from "../componentes/CartaoProximaEscala";
import TabelaEscalas from "../componentes/TabelaEscalas";
import { useCores, useEstilos } from "../estilos/cores";
import { SafeAreaView } from "react-native-safe-area-context";

function normalizarFiltro(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

export default function AgendaMensalUsuario({ navigation }) {
  const cores = useCores();
  const styles = useEstilos(estilosAgenda);
  const [escalas, setEscalas] = useState(null);
  const [user, setUser] = useState(null); // ✅ Estado do usuário logado
  const [versaoTempoReal, setVersaoTempoReal] = useState(0);
  useRealtimeEvents({
    onEscalasAlteradas: () => setVersaoTempoReal((valor) => valor + 1),
  });

  // carregar escalas do backend
  useEf(() => {
    async function carregarEscalas() {
      try {
        // busca usuário logado
        const userStr = await AsyncStorage.getItem("usuarioLogado");
        const userData = userStr ? JSON.parse(userStr) : null;
        setUser(userData);

        // busca escalas do backend
        const res = await fetch(
          "https://agendas-escalas-iasd-backend.onrender.com/api/escalas"
        );
        const data = await res.json();

        // converter datas
        const escalasComData = data.map((e) => {
          let dataFormatada;
          if (e.data.includes("-")) {
            const [ano, mes, dia] = e.data.split("-").map(Number);
            dataFormatada = new Date(ano, mes - 1, dia);
          } else if (e.data.includes("/")) {
            const [dia, mes, ano] = e.data.split("/").map(Number);
            dataFormatada = new Date(ano, mes - 1, dia);
          } else {
            // fallback: tenta criar diretamente
            dataFormatada = new Date(e.data);
          }
          // normalizar para início do dia (opcional, mas útil para comparações)
          dataFormatada.setHours(0, 0, 0, 0);
          return { ...e, data: dataFormatada };
        });
        setEscalas(escalasComData);
      } catch (err) {
        Alert.alert("Erro", "Não foi possível carregar as escalas.");
        setEscalas([]);
      }
    }
    carregarEscalas();
  }, [versaoTempoReal]);

  if (escalas === null) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
        edges={["top"]}
      >
        <ActivityIndicator size="large" color={cores.IconesTema} />
      </SafeAreaView>
    );
  }

  // processar escalas do mês atual
  const hoje = new Date();
  const mesAtual = hoje.getMonth();
  const anoAtual = hoje.getFullYear();

  // Normaliza o "hoje" para o início do dia (usar antes de comparar)
  hoje.setHours(0, 0, 0, 0);

  // Escalas gerais do mês atual (apenas da mesma igreja do usuário) — agora ordenadas
  const escalasDoMinisterio = user?.igreja && user?.ministerio
    ? escalas.filter(
        (escala) =>
          normalizarFiltro(escala.igreja) === normalizarFiltro(user.igreja) &&
          normalizarFiltro(escala.ministerio) === normalizarFiltro(user.ministerio)
      )
    : [];

  const escalasMes = escalasDoMinisterio
    .filter((e) => e.data.getMonth() === mesAtual && e.data.getFullYear() === anoAtual)
    .sort((a, b) => a.data.getTime() - b.data.getTime());

  // Escalas futuras ou de hoje (filtradas pela igreja) — já ordenadas
  const escalasFuturas = escalasDoMinisterio
    .filter((e) => e.data.getTime() >= hoje.getTime())
    .sort((a, b) => a.data.getTime() - b.data.getTime());

  const proxima = escalasFuturas.length > 0 ? escalasFuturas[0] : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cores.FundoDeTela }} edges={["top"]}>
      <View style={styles.container}>
        <Text style={styles.tituloPagina}>
          Escala Mensal do Ministério
        </Text>

        <View style={styles.cardContainer}>
          <CartaoProximaEscala escala={proxima} />
        </View>

        {/* Escalas Gerais do Mês */}
        <Text style={styles.listaTitulo}>Escalas deste mês</Text>
        <View style={styles.tabelaWrapper}>
          <TabelaEscalas escalas={escalasMes} rolagemInterna />
        </View>
      </View>

      {/* Rodapé */}
      <UsuarioInferior navigation={navigation} />
    </SafeAreaView>
  );
}

function estilosAgenda(cores) {
  return {
  container: {
    flex: 1,
    backgroundColor: cores.FundoDeTela,
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
  },
  tituloPagina: {
    fontSize: 21,
    fontWeight: "800",
    color: cores.Titulo,
    alignSelf: "flex-start",
  },
  tabelaWrapper: {
    width: "100%",
    marginTop: 16,
    flex: 1,
    minHeight: 160,
  },
  listaTitulo: {
    alignSelf: "flex-start",
    marginTop: 18,
    color: cores.Titulo,
    fontSize: 17,
    fontWeight: "800",
  },
  cardContainer: {
    marginTop: 14,
    width: "100%",
  },
  };
}
