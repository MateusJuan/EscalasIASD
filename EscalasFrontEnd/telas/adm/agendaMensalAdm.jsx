import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AdmInferior from "../barras/adminferior";
import CartaoProximaEscala from "../componentes/CartaoProximaEscala";
import TabelaEscalas from "../componentes/TabelaEscalas";
import { gerarPdfEscala } from "../utils/gerarPdfEscala";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";
import { SafeAreaView } from "react-native-safe-area-context";

const API_URL = "https://agendas-escalas-iasd-backend.onrender.com/api";

function parseDataEscala(valor) {
  if (!valor) return null;
  const texto = String(valor).trim();
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  const partes = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : br
      ? [Number(br[3]), Number(br[2]), Number(br[1])]
      : null;
  if (!partes) return null;
  const [ano, mes, dia] = partes;
  const data = new Date(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
    return null;
  }
  return data;
}

function chaveDoMes(data) {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

function nomeDoMes(data) {
  return data
    .toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    .replace(/^./, (letra) => letra.toLocaleUpperCase("pt-BR"));
}

function textoMinisterio(valor) {
  return String(valor || "").trim();
}

function normalizarFiltro(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

export default function AgendaMensalAdm({ navigation }) {
  const cores = useCores();
  const styles = useEstilos(estilosAgenda);
  const [escalas, setEscalas] = useState(null);
  const [user, setUser] = useState(null);
  const [modalPdf, setModalPdf] = useState(false);
  const [pdfMinisterio, setPdfMinisterio] = useState("");
  const [pdfMes, setPdfMes] = useState("");
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [versaoTempoReal, setVersaoTempoReal] = useState(0);
  useRealtimeEvents({
    onEscalasAlteradas: () => setVersaoTempoReal((valor) => valor + 1),
  });

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        const userStr = await AsyncStorage.getItem("usuarioLogado");
        const userData = userStr ? JSON.parse(userStr) : null;
        const res = await fetch(`${API_URL}/escalas`);
        if (!res.ok) throw new Error("Não foi possível carregar as escalas.");
        const dados = await res.json();
        const lista = (Array.isArray(dados) ? dados : [])
          .map((escala) => ({ ...escala, data: parseDataEscala(escala.data) }))
          .filter((escala) => escala.data);

        if (ativo) {
          setUser(userData);
          setEscalas(lista);
        }
      } catch {
        if (ativo) {
          Alert.alert("Não foi possível carregar", "Confira sua conexão e tente novamente.");
          setEscalas([]);
        }
      }
    }
    carregar();
    return () => {
      ativo = false;
    };
  }, [versaoTempoReal]);

  const escalasDaIgreja = useMemo(() => {
    if (!user?.igreja) return [];
    const igreja = normalizarFiltro(user.igreja);
    return (escalas || []).filter(
      (escala) => normalizarFiltro(escala.igreja) === igreja
    );
  }, [escalas, user]);

  const escalasDoMinisterio = useMemo(() => {
    const ministerio = normalizarFiltro(user?.ministerio);
    if (!ministerio) return [];
    return escalasDaIgreja.filter((escala) => normalizarFiltro(escala.ministerio) === ministerio);
  }, [escalasDaIgreja, user?.ministerio]);

  const ministerios = useMemo(() => {
    const unicos = new Map();
    escalasDaIgreja.forEach((escala) => {
      const nome = textoMinisterio(escala.ministerio);
      if (
        user?.tipo !== "developer" &&
        nome.toLocaleLowerCase("pt-BR") !== String(user?.ministerio || "").trim().toLocaleLowerCase("pt-BR")
      ) return;
      if (nome && !unicos.has(nome.toLocaleLowerCase("pt-BR"))) {
        unicos.set(nome.toLocaleLowerCase("pt-BR"), nome);
      }
    });
    return [...unicos.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [escalasDaIgreja, user]);

  const mesesDisponiveis = useMemo(() => {
    const meses = new Map();
    escalasDaIgreja.forEach(({ data }) => {
      const chave = chaveDoMes(data);
      if (!meses.has(chave)) {
        meses.set(chave, {
          chave,
          mes: data.getMonth() + 1,
          ano: data.getFullYear(),
          label: nomeDoMes(data),
        });
      }
    });
    return [...meses.values()].sort((a, b) => b.chave.localeCompare(a.chave));
  }, [escalasDaIgreja]);

  const hoje = new Date();
  const mesAtual = hoje.getMonth();
  const anoAtual = hoje.getFullYear();
  hoje.setHours(0, 0, 0, 0);

  const escalasMes = escalasDoMinisterio
    .filter((escala) => escala.data.getMonth() === mesAtual && escala.data.getFullYear() === anoAtual)
    .sort((a, b) => a.data - b.data || String(a.pessoa_nome).localeCompare(String(b.pessoa_nome), "pt-BR"));

  const proxima = escalasDoMinisterio
    .filter((escala) => escala.data >= hoje)
    .sort((a, b) => a.data - b.data)[0] || null;

  const escalasParaPdf = useMemo(() => {
    if (!pdfMinisterio || !pdfMes) return [];
    return escalasDaIgreja
      .filter((escala) =>
        textoMinisterio(escala.ministerio).toLocaleLowerCase("pt-BR") ===
          pdfMinisterio.toLocaleLowerCase("pt-BR") && chaveDoMes(escala.data) === pdfMes
      )
      .sort((a, b) => a.data - b.data);
  }, [escalasDaIgreja, pdfMinisterio, pdfMes]);

  const mesesDoMinisterio = useMemo(() => {
    if (!pdfMinisterio) return [];
    const nome = pdfMinisterio.toLocaleLowerCase("pt-BR");
    return mesesDisponiveis.filter((mes) =>
      escalasDaIgreja.some(
        (escala) => textoMinisterio(escala.ministerio).toLocaleLowerCase("pt-BR") === nome && chaveDoMes(escala.data) === mes.chave
      )
    );
  }, [escalasDaIgreja, mesesDisponiveis, pdfMinisterio]);

  function abrirExportacao() {
    const atualKey = chaveDoMes(new Date());
    const ministerioDoUsuario = ministerios.find(
      (nome) => nome.toLocaleLowerCase("pt-BR") === String(user?.ministerio || "").trim().toLocaleLowerCase("pt-BR")
    );
    const ministerioInicial = ministerioDoUsuario || ministerios[0] || "";
    const mesesDoInicial = mesesDisponiveis.filter((mes) =>
      escalasDaIgreja.some(
        (escala) => textoMinisterio(escala.ministerio).toLocaleLowerCase("pt-BR") === ministerioInicial.toLocaleLowerCase("pt-BR") && chaveDoMes(escala.data) === mes.chave
      )
    );
    const mesInicial = mesesDoInicial.find((item) => item.chave === atualKey) || mesesDoInicial[0];
    setPdfMes(mesInicial?.chave || "");
    setPdfMinisterio(ministerioInicial);
    setModalPdf(true);
  }

  function selecionarMinisterio(ministerio) {
    const atualKey = chaveDoMes(new Date());
    const mesesDoSelecionado = mesesDisponiveis.filter((mes) =>
      escalasDaIgreja.some(
        (escala) => textoMinisterio(escala.ministerio).toLocaleLowerCase("pt-BR") === ministerio.toLocaleLowerCase("pt-BR") && chaveDoMes(escala.data) === mes.chave
      )
    );
    const mesInicial = mesesDoSelecionado.find((item) => item.chave === atualKey) || mesesDoSelecionado[0];
    setPdfMinisterio(ministerio);
    setPdfMes(mesInicial?.chave || "");
  }

  async function exportarPdf() {
    if (!pdfMinisterio || escalasParaPdf.length === 0) {
      Alert.alert("Sem escalas", "Não há pessoas escaladas para esse ministério neste mês.");
      return;
    }

    const mesSelecionado = mesesDisponiveis.find((item) => item.chave === pdfMes);
    const [anoTexto, mesTexto] = pdfMes.split("-");
    try {
      setGerandoPdf(true);
      await gerarPdfEscala({
        escalas: escalasParaPdf,
        ministerio: pdfMinisterio,
        mes: mesSelecionado?.mes || Number(mesTexto),
        ano: mesSelecionado?.ano || Number(anoTexto),
        igreja: user?.igreja,
        geradoPor: user?.nome,
      });
      setModalPdf(false);
    } catch (error) {
      Alert.alert("Erro ao gerar PDF", error.message || "Tente novamente.");
    } finally {
      setGerandoPdf(false);
    }
  }

  if (escalas === null) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: "center", alignItems: "center" }]} edges={["top"]}>
        <ActivityIndicator size="large" color={cores.BotaoPadrao} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cores.FundoDeTela }} edges={["top"]}>
      <View style={styles.container}>
        <View style={styles.cabecalhoPagina}>
          <Text style={styles.tituloPagina}>Escala Mensal do Ministério</Text>
          <TouchableOpacity onPress={abrirExportacao} style={styles.iconePdf}>
            <MaterialCommunityIcons name="file-pdf-box" size={25} color={cores.IconesTema} />
          </TouchableOpacity>
        </View>

        <View style={styles.cardContainer}>
          <CartaoProximaEscala escala={proxima} />
        </View>

        <Text style={styles.listaTitulo}>Escalas deste mês</Text>
        <View style={styles.tabelaWrapper}>
          <TabelaEscalas escalas={escalasMes} rolagemInterna />
        </View>
      </View>

      <Modal
        transparent
        visible={modalPdf}
        animationType="fade"
        onRequestClose={() => setModalPdf(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitulo}>Exportar escala</Text>
                <Text style={styles.modalSubtitulo}>
                  {user?.tipo === "developer" ? "Escolha o ministério e o mês." : "Escolha o mês da escala do seu ministério."}
                </Text>
              </View>
              <TouchableOpacity style={styles.fecharModal} onPress={() => setModalPdf(false)} accessibilityRole="button" accessibilityLabel="Fechar">
                <MaterialCommunityIcons name="close" size={21} color={cores.Texto} />
              </TouchableOpacity>
            </View>

            {user?.tipo === "developer" ? (
              <>
                <Text style={styles.rotulo}>Ministério</Text>
                {ministerios.length === 0 ? (
                  <Text style={styles.semOpcoes}>Ainda não há ministérios com escalas cadastradas.</Text>
                ) : (
                  <ScrollView style={styles.listaMinisterios} nestedScrollEnabled>
                    <View style={styles.chipsMinisterios}>
                      {ministerios.map((ministerio) => {
                        const selecionado = pdfMinisterio === ministerio;
                        return (
                          <TouchableOpacity
                            key={ministerio}
                            style={[styles.chip, selecionado && styles.chipAtivo]}
                            onPress={() => selecionarMinisterio(ministerio)}
                          >
                            <Text style={[styles.chipTexto, selecionado && styles.chipTextoAtivo]}>{ministerio}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                )}
              </>
            ) : (
              <View style={styles.resumoPdf}>
                <MaterialCommunityIcons name="account-group-outline" size={19} color={cores.BotaoPadrao} />
                <Text style={styles.resumoPdfTexto}>{user?.ministerio || "Ministério não informado"}</Text>
              </View>
            )}

            <Text style={[styles.rotulo, { marginTop: 17 }]}>Mês</Text>
            {mesesDoMinisterio.length === 0 ? (
              <Text style={styles.semOpcoes}>Esse ministério ainda não tem escalas cadastradas.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipsMeses}>
                  {mesesDoMinisterio.map((mes) => {
                    const selecionado = pdfMes === mes.chave;
                    return (
                      <TouchableOpacity
                        key={mes.chave}
                        style={[styles.chip, selecionado && styles.chipAtivo]}
                        onPress={() => setPdfMes(mes.chave)}
                      >
                        <Text style={[styles.chipTexto, selecionado && styles.chipTextoAtivo]}>{mes.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            )}

            <View style={styles.resumoPdf}>
              <MaterialCommunityIcons name="account-multiple" size={19} color={cores.BotaoPadrao} />
              <Text style={styles.resumoPdfTexto}>
                {escalasParaPdf.length} {escalasParaPdf.length === 1 ? "pessoa escalada" : "pessoas escaladas"}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.botaoGerar, (gerandoPdf || escalasParaPdf.length === 0) && styles.botaoDesativado]}
              onPress={exportarPdf}
              disabled={gerandoPdf || escalasParaPdf.length === 0}
            >
              {gerandoPdf ? (
                <ActivityIndicator color={cores.BotaoTexto} />
              ) : (
                <>
                  <MaterialCommunityIcons name="file-pdf-box" size={19} color={cores.BotaoTexto} />
                  <Text style={styles.botaoGerarTexto}>Gerar e compartilhar PDF</Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.botaoCancelar} onPress={() => setModalPdf(false)}>
              <Text style={styles.botaoCancelarTexto}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <AdmInferior navigation={navigation} route={{ params: { user } }} />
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
    carregando: {
      flex: 1,
      backgroundColor: cores.FundoDeTela,
      alignItems: "center",
      justifyContent: "center",
    },
    textoCarregando: {
      color: cores.TextoSecundario,
      marginTop: 12,
      fontSize: 14,
    },
    conteudo: {
      paddingHorizontal: 18,
      paddingTop: 24,
      paddingBottom: 110,
    },
    cabecalho: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 21,
    },
    cabecalhoTexto: {
      flex: 1,
      paddingRight: 10,
    },
    tituloPagina: {
      fontSize: 21,
      fontWeight: "800",
      color: cores.Titulo,
      textAlign: "center",
    },
    cabecalhoPagina: {
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      minHeight: 20,
    },
    iconePdf: {
      position: "absolute",
      right: 4,
      minWidth: 44,
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    tabelaWrapper: {
      flex: 1,
      width: "100%",
      marginTop: 20,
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
      marginTop: 20,
      width: "100%",
    },
    subtituloPagina: {
      fontSize: 13,
      color: cores.TextoSecundario,
      marginTop: 4,
    },
    botaoPdf: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      backgroundColor: cores.BotaoPadrao,
      paddingHorizontal: 13,
      borderRadius: 13,
      elevation: 2,
    },
    botaoPdfTexto: {
      color: cores.BotaoTexto,
      fontSize: 12,
      fontWeight: "700",
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    tituloSecao: {
      fontSize: 17,
      fontWeight: "800",
      color: cores.Titulo,
    },
    metaSecao: {
      marginTop: 3,
      fontSize: 12,
      color: cores.TextoSecundario,
    },
    mesBadge: {
      color: cores.BotaoPadrao,
      backgroundColor: cores.FundoCard,
      borderRadius: 20,
      paddingHorizontal: 11,
      paddingVertical: 7,
      fontSize: 11,
      fontWeight: "700",
      overflow: "hidden",
    },
    listaEscalas: {
      gap: 9,
    },
    escalaCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: cores.FundoCard,
      borderRadius: 15,
      padding: 11,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
    },
    dataBadge: {
      width: 48,
      height: 51,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      backgroundColor: cores.FundoDeTela,
      marginRight: 12,
    },
    dataDia: {
      color: cores.BotaoPadrao,
      fontWeight: "800",
      fontSize: 18,
      lineHeight: 21,
    },
    dataMes: {
      color: cores.TextoSecundario,
      fontSize: 9,
      fontWeight: "700",
    },
    escalaInfo: {
      flex: 1,
    },
    escalaMinisterio: {
      color: cores.Titulo,
      fontSize: 14,
      fontWeight: "700",
    },
    escalaPessoa: {
      color: cores.Texto,
      fontSize: 12,
      marginTop: 3,
    },
    escalaDia: {
      color: cores.TextoSecundario,
      fontSize: 11,
      marginTop: 3,
    },
    estadoVazioTopo: {
      flexDirection: "row",
      alignItems: "center",
      padding: 15,
      borderRadius: 15,
      backgroundColor: cores.FundoCard,
      marginBottom: 24,
    },
    estadoVazio: {
      alignItems: "center",
      paddingHorizontal: 24,
      paddingVertical: 34,
      borderRadius: 16,
      backgroundColor: cores.FundoCard,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
    },
    vazioTitulo: {
      color: cores.Titulo,
      fontWeight: "700",
      fontSize: 14,
      marginTop: 10,
    },
    estadoVazioTexto: {
      flex: 1,
      color: cores.TextoSecundario,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 4,
      textAlign: "center",
    },
    modalOverlay: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
      backgroundColor: cores.ModalFundo,
    },
    modalCard: {
      width: "100%",
      maxHeight: "88%",
      backgroundColor: cores.ModalContainer,
      borderRadius: 18,
      padding: 20,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    modalTitulo: {
      color: cores.Titulo,
      fontSize: 16,
      fontWeight: "bold",
    },
    modalSubtitulo: {
      color: cores.TextoSecundario,
      fontSize: 12,
      marginTop: 4,
    },
    fecharModal: {
      minWidth: 44,
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    rotulo: {
      color: cores.Titulo,
      fontWeight: "700",
      fontSize: 13,
      marginBottom: 7,
    },
    listaMinisterios: {
      maxHeight: 145,
    },
    chipsMinisterios: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      paddingBottom: 4,
    },
    chipsMeses: {
      flexDirection: "row",
      gap: 8,
      paddingBottom: 3,
    },
    chip: {
      paddingHorizontal: 10,
      minHeight: 40,
      paddingVertical: 9,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: cores.InputBorda,
      backgroundColor: cores.FundoInput,
    },
    chipAtivo: {
      backgroundColor: cores.BotaoPadrao,
      borderColor: cores.BotaoPadrao,
    },
    chipTexto: {
      color: cores.Texto,
      fontSize: 12,
      fontWeight: "600",
    },
    chipTextoAtivo: {
      color: cores.BotaoTexto,
    },
    semOpcoes: {
      padding: 12,
      borderRadius: 10,
      backgroundColor: cores.FundoDeTela,
      color: cores.TextoSecundario,
      fontSize: 12,
    },
    resumoPdf: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 12,
      marginBottom: 10,
      gap: 8,
    },
    resumoPdfTexto: {
      color: cores.Texto,
      fontSize: 13,
      fontWeight: "600",
    },
    botaoGerar: {
      minHeight: 50,
      flexDirection: "row",
      gap: 8,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      backgroundColor: cores.BotaoPadrao,
      paddingHorizontal: 15,
    },
    botaoDesativado: {
      opacity: 0.5,
    },
    botaoGerarTexto: {
      color: cores.BotaoTexto,
      fontSize: 13,
      fontWeight: "700",
    },
    botaoCancelar: {
      minHeight: 38,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },
    botaoCancelarTexto: {
      color: cores.TextoSecundario,
      fontSize: 13,
      fontWeight: "600",
    },
  };
}
