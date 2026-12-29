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
import { MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AdmInferior from "../barras/adminferior";
import { gerarPdfEscala } from "../utils/gerarPdfEscala";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";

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

function nomeDoDia(data) {
  return data
    .toLocaleDateString("pt-BR", { weekday: "long" })
    .replace(/^./, (letra) => letra.toLocaleUpperCase("pt-BR"));
}

function textoMinisterio(valor) {
  return String(valor || "").trim();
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
    const igreja = String(user.igreja).trim().toLocaleLowerCase("pt-BR");
    return (escalas || []).filter(
      (escala) => String(escala.igreja || "").trim().toLocaleLowerCase("pt-BR") === igreja
    );
  }, [escalas, user]);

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

  const escalasMes = escalasDaIgreja
    .filter((escala) => escala.data.getMonth() === mesAtual && escala.data.getFullYear() === anoAtual)
    .sort((a, b) => a.data - b.data || String(a.pessoa_nome).localeCompare(String(b.pessoa_nome), "pt-BR"));

  const proxima = escalasDaIgreja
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
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={cores.BotaoPadrao} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: cores.FundoDeTela }}>
      <View style={styles.container}>
        <View style={styles.cabecalhoPagina}>
          <Text style={styles.tituloPagina}>Escala Mensal da Igreja</Text>
          <TouchableOpacity onPress={abrirExportacao} style={styles.iconePdf}>
            <MaterialIcons name="picture-as-pdf" size={24} color={cores.IconesTema} />
          </TouchableOpacity>
        </View>

        <View style={styles.cardContainer}>
          <View style={styles.card}>
            <View style={styles.cardItem}>
              <MaterialIcons name="calendar-today" size={24} color={cores.IconesPadrao} />
              <View style={styles.cardItemText}>
                <Text style={styles.cardTitle}>Dia da Semana</Text>
                <Text style={styles.cardDate}>
                  {proxima ? nomeDoDia(proxima.data) : "-"}
                </Text>
              </View>
            </View>

            <View style={styles.cardItem}>
              <MaterialIcons name="calendar-month" size={24} color={cores.IconesPadrao} />
              <View style={styles.cardItemText}>
                <Text style={styles.cardTitle}>Data</Text>
                <Text style={styles.cardDate}>
                  {proxima ? proxima.data.toLocaleDateString("pt-BR") : "-"}
                </Text>
              </View>
            </View>

            <View style={styles.cardItem}>
              <MaterialIcons name="church" size={24} color={cores.IconesPadrao} />
              <View style={styles.cardItemText}>
                <Text style={styles.cardTitle}>Ministério</Text>
                <Text style={styles.cardDate}>{proxima ? proxima.ministerio : "-"}</Text>
              </View>
            </View>

            <View style={styles.cardItem}>
              <MaterialIcons name="person" size={24} color={cores.IconesPadrao} />
              <View style={styles.cardItemText}>
                <Text style={styles.cardTitle}>Nome</Text>
                <Text style={styles.cardDate}>{proxima ? proxima.pessoa_nome : "-"}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.tabelaWrapper}>
          <ScrollView>
            <View style={styles.tabelaLinhaHeader}>
              <Text style={styles.tabelaHeaderTexto}>DIA</Text>
              <Text style={styles.tabelaHeaderTexto}>MÊS</Text>
              <Text style={styles.tabelaHeaderTexto}>MINISTÉRIO</Text>
              <Text style={styles.tabelaHeaderTexto}>NOME</Text>
            </View>

            {escalasMes.length === 0 ? (
              <Text style={styles.textoVazio}>Nenhuma escala encontrada.</Text>
            ) : (
              escalasMes.map((item, index) => {
                const mes = item.data.toLocaleDateString("pt-BR", { month: "long" });
                const dia = item.data.getDate();
                const diaSemana = nomeDoDia(item.data);
                return (
                  <View key={item.id || index} style={styles.tabelaLinha}>
                    <Text style={styles.tabelaTexto}>{diaSemana}</Text>
                    <Text style={styles.tabelaTexto}>{dia} / {mes}</Text>
                    <Text style={styles.tabelaTexto}>{item.ministerio}</Text>
                    <Text style={styles.tabelaTexto}>{item.pessoa_nome}</Text>
                  </View>
                );
              })
            )}
          </ScrollView>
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
              <TouchableOpacity style={styles.fecharModal} onPress={() => setModalPdf(false)}>
                <MaterialIcons name="close" size={21} color={cores.Texto} />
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
                <MaterialIcons name="groups" size={19} color={cores.BotaoPadrao} />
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
              <MaterialIcons name="people-alt" size={19} color={cores.BotaoPadrao} />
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
                  <MaterialIcons name="picture-as-pdf" size={19} color={cores.BotaoTexto} />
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
    </View>
  );
}

function estilosAgenda(cores) {
  return {
    container: {
      flex: 1,
      backgroundColor: cores.FundoDeTela,
      alignItems: "center",
      paddingHorizontal: 10,
      paddingTop: 20,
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
      fontSize: 16,
      fontWeight: "600",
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
      padding: 3,
    },
    tabelaWrapper: {
      flex: 1,
      width: "100%",
      marginTop: 20,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
      borderRadius: 10,
      overflow: "hidden",
      backgroundColor: cores.FundoTabela,
    },
    tabelaLinhaHeader: {
      flexDirection: "row",
      justifyContent: "space-around",
      backgroundColor: cores.Barras,
      paddingVertical: 8,
    },
    tabelaHeaderTexto: {
      color: cores.IconesPadrao,
      fontWeight: "bold",
      fontSize: 12,
      textAlign: "center",
      flex: 1,
    },
    tabelaLinha: {
      flexDirection: "row",
      justifyContent: "space-around",
      paddingVertical: 6,
      borderBottomWidth: 1,
      borderColor: cores.ListasBordas,
    },
    tabelaTexto: {
      flex: 1,
      textAlign: "center",
      fontSize: 12,
      color: cores.Titulo,
    },
    textoVazio: {
      textAlign: "center",
      margin: 10,
      color: cores.TextoSecundario,
    },
    cardContainer: {
      marginTop: 20,
      width: "100%",
    },
    card: {
      backgroundColor: cores.Barras,
      borderRadius: 20,
      paddingVertical: 20,
      paddingHorizontal: 25,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
      elevation: 6,
    },
    cardItem: {
      alignItems: "center",
      justifyContent: "center",
      flex: 1,
    },
    cardItemText: {
      marginTop: 8,
      alignItems: "center",
    },
    cardTitle: {
      color: cores.IconesPadrao,
      fontSize: 12,
      fontWeight: "500",
    },
    cardDate: {
      color: cores.IconesPadrao,
      fontSize: 15,
      fontWeight: "bold",
      marginTop: 2,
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
    proximaCard: {
      flexDirection: "row",
      alignItems: "center",
      padding: 16,
      borderRadius: 18,
      backgroundColor: cores.Barras,
      marginBottom: 25,
    },
    proximaIcone: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: cores.FundoCard,
      marginRight: 12,
    },
    proximaInfo: {
      flex: 1,
    },
    proximaLabel: {
      color: "#A9C7C5",
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 1,
      marginBottom: 4,
    },
    proximaMinisterio: {
      color: cores.IconesPadrao,
      fontSize: 15,
      fontWeight: "700",
    },
    proximaPessoa: {
      color: "#D6E1E5",
      fontSize: 12,
      marginTop: 3,
    },
    proximaData: {
      minWidth: 48,
      alignItems: "center",
      borderLeftWidth: 1,
      borderLeftColor: "rgba(255,255,255,0.18)",
      paddingLeft: 12,
      marginLeft: 8,
    },
    proximaDia: {
      color: cores.IconesPadrao,
      fontSize: 22,
      fontWeight: "800",
    },
    proximaDiaSemana: {
      color: "#A9C7C5",
      fontSize: 10,
      textTransform: "uppercase",
      marginTop: 1,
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
      borderRadius: 10,
      padding: 20,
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
      padding: 2,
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
      paddingVertical: 7,
      borderRadius: 5,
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
      minHeight: 42,
      flexDirection: "row",
      gap: 8,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 5,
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
