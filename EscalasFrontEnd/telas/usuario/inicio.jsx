import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  ActivityIndicator,
  Modal,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import UsuarioInferior from "../barras/usuarioinferior";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";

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
      <View style={styles.container}>
        <Text style={{ marginTop: 50, textAlign: "center", color: cores.Texto }}>
          Usuário não encontrado. Por favor, faça login novamente.
        </Text>
      </View>
    );
  }

  if (escalas === null) {
    return (
      <View
        style={[styles.container, { justifyContent: "center", alignItems: "center" }]}
      >
        <ActivityIndicator size="large" color={cores.BotaoPadrao} />
      </View>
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
    <View style={styles.container}>
      {/* TOPO */}
      <View style={styles.topo}>
        <Image
          source={require("../../img/Logo Circular.png")}
          style={styles.logo}
        />
        <View style={styles.searchContainer}>
          <MaterialIcons
            name="search"
            size={16}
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

      {/* PRÓXIMA ESCALA */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 105 }}>
      <View style={styles.cardContainer}>
        <Text style={styles.escalaTexto}>Próxima escala</Text>
        <View style={styles.card}>
          <View style={styles.cardItem}>
            <MaterialIcons name="calendar-today" size={24} color={cores.IconesPadrao}/>
            <View style={styles.cardItemText}>
              <Text style={styles.cardTitle}>Dia da Semana</Text>
              <Text style={styles.cardDate}>
                {proxima ? proxima.data.toLocaleDateString("pt-BR", { weekday: "long" }).charAt(0).toUpperCase() + proxima.data.toLocaleDateString("pt-BR", { weekday: "long" }).slice(1) : "-"}
              </Text>
            </View>
          </View>

          <View style={styles.cardItem}>
            <MaterialIcons name="calendar-month" size={24} color={cores.IconesPadrao}/>
            <View style={styles.cardItemText}>
              <Text style={styles.cardTitle}>Data</Text>
              <Text style={styles.cardDate}>
                {proxima ? proxima.data.toLocaleDateString("pt-BR") : "-"}
              </Text>
            </View>
          </View>

          <View style={styles.cardItem}>
            <MaterialIcons name="church" size={24} color={cores.IconesPadrao}/>
            <View style={styles.cardItemText}>
              <Text style={styles.cardTitle}>Ministério</Text>
              <Text style={styles.cardDate}>{proxima ? proxima.ministerio : "-"}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* MINHA ESCALA MENSAL */}
      <Text style={styles.escalaTexto}>Minha escala neste mês</Text>
      <View style={styles.tabela}>
        <View style={styles.tabelaLinhaHeader}>
            <Text style={styles.tabelaHeaderTexto}>DIA DA SEMANA</Text>
            <Text style={styles.tabelaHeaderTexto}>DATA</Text>
            <Text style={styles.tabelaHeaderTexto}>MÊS</Text>
            <Text style={styles.tabelaHeaderTexto}>MINISTÉRIO</Text>
        </View>
        <View>
          {escalasFiltradas.length === 0 && (
            <Text style={{ padding: 8, textAlign: "center", color: cores.TextoSecundario }}>
              Nenhuma escala encontrada.
            </Text>
          )}
          {escalasFiltradas.map((item, index) => {
            const dataObj = item.data;
            const dia = dataObj.getDate();
            const mes = dataObj.toLocaleDateString("pt-BR", { month: "long" });

            const diasSemana = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
            const diaSemana = diasSemana[dataObj.getDay()];

            return (
              <View key={index} style={styles.tabelaLinha}>
                <Text style={styles.tabelaTexto}>{diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1)}</Text>
                <Text style={styles.tabelaTexto}>{dia}</Text>
                <Text style={styles.tabelaTexto}>{mes.charAt(0).toUpperCase() + mes.slice(1)}</Text>
                <Text style={styles.tabelaTexto}>{item.ministerio}</Text>
              </View>
            );
          })}
        </View>
      </View>
      {/* MINHA ESCALA DO PRÓXIMO MÊS */}
      <Text style={styles.escalaTexto}>Minha escala no próximo mês</Text>
      <View style={styles.tabela}>
        <View style={styles.tabelaLinhaHeader}>
          <Text style={styles.tabelaHeaderTexto}>DIA DA SEMANA</Text>
          <Text style={styles.tabelaHeaderTexto}>DATA</Text>
          <Text style={styles.tabelaHeaderTexto}>MÊS</Text>
          <Text style={styles.tabelaHeaderTexto}>MINISTÉRIO</Text>
        </View>
        <View>
          {escalasUsuarioProximoMesFiltradas.length === 0 && (
            <Text style={{ padding: 8, textAlign: "center", color: cores.TextoSecundario }}>
              Nenhuma escala encontrada.
            </Text>
          )}
          {escalasUsuarioProximoMesFiltradas.map((item, index) => {
            const dataObj = item.data;
            const dia = dataObj.getDate();
            const mes = dataObj.toLocaleDateString("pt-BR", { month: "long" });

            const diasSemana = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
            const diaSemana = diasSemana[dataObj.getDay()];

            return (
              <View key={index} style={styles.tabelaLinha}>
                <Text style={styles.tabelaTexto}>
                  {diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1)}
                </Text>
                <Text style={styles.tabelaTexto}>{dia}</Text>
                <Text style={styles.tabelaTexto}>
                  {mes.charAt(0).toUpperCase() + mes.slice(1)}
                </Text>
                <Text style={styles.tabelaTexto}>{item.ministerio}</Text>
              </View>
            );
          })}
        </View>
      </View>
      </ScrollView>
      {/* RODAPÉ */}
      <UsuarioInferior navigation={navigation} />

      {/* MODAIS DE ERRO E SUCESSO */}
      <Modal transparent visible={modalSucesso} animationType="fade">
        <View style={styles.modalBackground}>
          <View style={[styles.modalContainer, { backgroundColor: "#4BB543" }]}>
            <Text style={styles.modalTexto}>{mensagemModal}</Text>
          </View>
        </View>
      </Modal>

      <Modal transparent visible={modalErro} animationType="fade">
        <View style={styles.modalBackground}>
          <View style={[styles.modalContainer, { backgroundColor: "#FF4C4C" }]}>
            <Text style={styles.modalTexto}>{mensagemModal}</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function estilosInicio(cores) {
  return {
  container: {
    flex: 1,
    backgroundColor: cores.FundoDeTela,
  },
  topo: {
    backgroundColor: cores.Barras,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    height: 92,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  logo: {
    width: 50,
    height: 50,
    resizeMode: "contain",
  },
  searchContainer: {
    flexDirection: "row",
    backgroundColor: cores.FundoCard,
    alignItems: "center",
    borderRadius: 15,
    paddingHorizontal: 10,
    flex: 1,
    marginHorizontal: 10,
    height: 42,
    borderWidth: 1,
    borderColor: cores.ListasBordas,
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
    paddingHorizontal: 16,
    marginTop: 17,
  },
  card: {
    backgroundColor: cores.Barras,
    borderRadius: 18,
    paddingVertical: 17,
    paddingHorizontal: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    elevation: 3,
  },
  cardItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    minWidth: "30%",
    paddingHorizontal: 3,
  },
  cardItemText: {
    marginTop: 5,
    alignItems: "center"
  },
  cardTitle: {
    color: cores.IconesPadrao,
    fontSize: 10,
    letterSpacing: 0.2,
  },
  cardDate: {
    color: cores.IconesPadrao,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  escalaTexto: {
    marginTop: 22,
    marginBottom: 2,
    marginLeft: 17,
    fontSize: 16,
    fontWeight: "700",
    color: cores.Texto,
  },
  tabela: {
    marginTop: 9,
    marginHorizontal: 14,
    marginBottom: 2,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: cores.FundoTabela,
    borderWidth: 1,
    borderColor: cores.ListasBordas,
  },
  tabelaLinhaHeader: {
    flexDirection: "row",
    backgroundColor: cores.Barras,
    paddingVertical: 11,
    paddingHorizontal: 5,
  },
  tabelaLinha: {
    flexDirection: "row",
    backgroundColor: cores.FundoTabela,
    paddingVertical: 11,
    paddingHorizontal: 5,
    borderBottomWidth: 1,
    borderBottomColor: cores.ListasBordas,
  },
  tabelaHeaderTexto: {
    flex: 1,
    fontWeight: "bold",
    color: cores.IconesPadrao,
    textAlign: "center",
    fontSize: 10,
    letterSpacing: 0.15,
  },
  tabelaTexto: {
    flex: 1,
    textAlign: "center",
    fontSize: 12,
    paddingHorizontal: 2,
    color: cores.Titulo,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: cores.ModalFundo,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalContainer: {
    backgroundColor: cores.ModalContainer,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  modalTexto: {
    fontSize: 16,
    fontWeight: "bold",
    color: cores.IconesPadrao,
    textAlign: "center",
  },
  };
}
