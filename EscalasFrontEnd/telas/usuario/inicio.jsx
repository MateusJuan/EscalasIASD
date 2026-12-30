import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import UsuarioInferior from "../barras/usuarioinferior";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";
import { SafeAreaView } from "react-native-safe-area-context";
import ModalFeedback from "../componentes/ModalFeedback";
import CartaoProximaEscala from "../componentes/CartaoProximaEscala";
import TabelaEscalas from "../componentes/TabelaEscalas";

// Função para criar datas de forma segura
function parseDataSeguro(dataStr) {
  if (!dataStr) return null;

  const parts = dataStr.includes("/") ? dataStr.split("/") : dataStr.split("-");
  if (parts.length !== 3) return null;

  let dia, mes, ano;
  if (dataStr.includes("/")) {
    // Formato dd/mm/yyyy
    [dia, mes, ano] = parts.map(Number);
  } else {
    // Formato yyyy-mm-dd
    [ano, mes, dia] = parts.map(Number);
  }

  // Cria data usando string ISO para evitar ajuste automático
  const isoStr = `${ano.toString().padStart(4, "0")}-${mes
    .toString()
    .padStart(2, "0")}-${dia.toString().padStart(2, "0")}T00:00:00`;
  const data = new Date(isoStr);

  return data;
}

export default function InicioUsuario({ navigation, route }) {
  const cores = useCores();
  const styles = useEstilos(estilosInicio);
  const [user, setUser] = useState(route.params?.user || null);
  const [escalas, setEscalas] = useState(null);
  const [search, setSearch] = useState("");
  const [versaoTempoReal, setVersaoTempoReal] = useState(0);
  useRealtimeEvents({
    onEscalasAlteradas: () => setVersaoTempoReal((valor) => valor + 1),
  });

  // Modais de erro/sucesso
  const [modalErro, setModalErro] = useState(false);
  const [modalSucesso, setModalSucesso] = useState(false);
  const [mensagemModal, setMensagemModal] = useState("");

  const mostrarErro = (mensagem) => {
    setMensagemModal(mensagem);
    setModalErro(true);
    setTimeout(() => setModalErro(false), 1000);
  };

  const mostrarSucesso = (mensagem) => {
    setMensagemModal(mensagem);
    setModalSucesso(true);
    setTimeout(() => setModalSucesso(false), 1000);
  };

  // Carregar usuário logado
  useEffect(() => {
    async function loadUser() {
      if (!user) {
        try {
          const jsonValue = await AsyncStorage.getItem("usuarioLogado");
          if (jsonValue != null) {
            setUser(JSON.parse(jsonValue));
          } else {
            mostrarErro("Usuário não encontrado. Faça login novamente.");
            setTimeout(() => navigation.navigate("Login"), 2000);
          }
        } catch (e) {
          mostrarErro("Falha ao carregar usuário.");
          setTimeout(() => navigation.navigate("Login"), 2000);
        }
      }
    }
    loadUser();
  }, []);

  // Carregar escalas
  useEffect(() => {
    async function carregarEscalas() {
      try {
        const res = await fetch(
          "https://agendas-escalas-iasd-backend.onrender.com/api/escalas"
        );
        const data = await res.json();

        const escalasComData = data.map((e) => ({
          ...e,
          data: parseDataSeguro(e.data),
        }));

        setEscalas(escalasComData);
      } catch (error) {
        mostrarErro("Não foi possível carregar as escalas.");
        setEscalas([]);
      }
    }

    carregarEscalas();
  }, [versaoTempoReal]);

  if (!user || !user.id) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <Text style={{ marginTop: 50, textAlign: "center", color: cores.Texto }}>
          Usuário não encontrado. Por favor, faça login novamente.
        </Text>
      </SafeAreaView>
    );
  }

  if (escalas === null) {
    return (
      <SafeAreaView
        style={[styles.container, { justifyContent: "center", alignItems: "center" }]}
        edges={["top"]}
      >
        <ActivityIndicator size="large" color={cores.BotaoPadrao} />
      </SafeAreaView>
    );
  }

  const hoje = new Date();
  const mesAtual = hoje.getMonth();
  const anoAtual = hoje.getFullYear();

  const escalasUsuarioMes = escalas.filter(
    (e) =>
      String(e.pessoa_id) === String(user.id) &&
      e.data &&
      e.data.getMonth() === mesAtual &&
      e.data.getFullYear() === anoAtual
  );

  const hojeSemHora = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  
  const futuras = escalasUsuarioMes
    .filter(e => e.data && e.data >= hojeSemHora) // só datas iguais ou depois de hoje
    .sort((a, b) => a.data - b.data);

  const proxima = futuras[0] || null; // se não houver nenhuma futura, proxima será null

  const escalasFiltradas = escalasUsuarioMes.filter((e) =>
    String(e.ministerio || "").toLowerCase().includes(search.toLowerCase())
  );

 // Depois dessa parte que já existe:
  escalasFiltradas.sort((a, b) => a.data.getDate() - b.data.getDate());

  // === Escalas do próximo mês ===
  const proximoMes = (mesAtual + 1) % 12;
  const anoProximoMes = mesAtual === 11 ? anoAtual + 1 : anoAtual;

  const escalasUsuarioProximoMes = escalas.filter(
    (e) =>
      String(e.pessoa_id) === String(user.id) &&
      e.data &&
      e.data.getMonth() === proximoMes &&
      e.data.getFullYear() === anoProximoMes
  );

  const escalasUsuarioProximoMesFiltradas = escalasUsuarioProximoMes.filter((e) =>
    String(e.ministerio || "").toLowerCase().includes(search.toLowerCase())
  );

  escalasUsuarioProximoMesFiltradas.sort((a, b) => a.data.getDate() - b.data.getDate());

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* TOPO */}
      <View style={styles.topo}>
        <Image
          source={require("../../img/Logo Circular.png")}
          style={styles.logo}
        />
        <View style={styles.searchContainer}>
          <MaterialCommunityIcons
            name="magnify"
            size={19}
            color={cores.Icones}
            style={styles.searchIcon}
          />
          <TextInput
            placeholder="Pesquisar ministério"
            placeholderTextColor={cores.Icones}
            style={styles.input}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <ScrollView
        style={styles.dashboardScroll}
        contentContainerStyle={styles.dashboardContent}
        showsVerticalScrollIndicator={false}
      >
      {/* PRÓXIMA ESCALA */}
      <View style={styles.cardContainer}>
        <CartaoProximaEscala escala={proxima} />
      </View>

      <View style={styles.dashboardSection}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Minha escala deste mês</Text>
            <Text style={styles.sectionCaption}>Suas próximas designações</Text>
          </View>
        </View>
        <TabelaEscalas
          escalas={escalasFiltradas}
          mostrarPessoa={false}
          mensagemVazia="Nenhuma escala sua encontrada neste mês."
        />
      </View>

      <View style={styles.dashboardSection}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Minha escala do próximo mês</Text>
            <Text style={styles.sectionCaption}>Suas próximas designações</Text>
          </View>
        </View>
        <TabelaEscalas
          escalas={escalasUsuarioProximoMesFiltradas}
          mostrarPessoa={false}
          mensagemVazia="Nenhuma escala encontrada."
        />
      </View>
      </ScrollView>
      {/* RODAPÉ */}
      <UsuarioInferior navigation={navigation} />

      <ModalFeedback visible={modalSucesso} tipo="sucesso" mensagem={mensagemModal} />
      <ModalFeedback visible={modalErro} mensagem={mensagemModal} />
    </SafeAreaView>
  );
}

function estilosInicio(cores) {
  return {
  container: {
    flex: 1,
    backgroundColor: cores.FundoDeTela,
  },
  dashboardScroll: {
    flex: 1,
  },
  dashboardContent: {
    paddingBottom: 22,
  },
  topo: {
    backgroundColor: cores.Barras,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    minHeight: 88,
    paddingVertical: 12,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  logo: {
    width: 50,
    height: 50,
    resizeMode: "contain",
  },
  searchContainer: {
    flexDirection: "row",
    backgroundColor: cores.FundoDeTela,
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 10,
    flex: 1,
    marginHorizontal: 10,
    height: 35,
  },
  searchIcon: {
    marginRight: 5
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 14,
    color: cores.InputTexto,
  },
  cardContainer: {
    paddingHorizontal: 20,
    marginTop: 14,
  },
  dashboardSection: {
    marginHorizontal: 16,
    marginTop: 20,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    color: cores.Titulo,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "800",
  },
  sectionCaption: {
    color: cores.TextoSecundario,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  };
}
