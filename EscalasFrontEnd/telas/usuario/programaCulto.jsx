import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  View,
  TouchableOpacity,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import UsuarioInferior from "../barras/usuarioinferior";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";
import { SafeAreaView } from "react-native-safe-area-context";

const API_URL = "https://agendas-escalas-iasd-backend.onrender.com/api";

async function lerResposta(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const erro = new Error(data.error || "Não foi possível carregar os dados.");
    erro.status = res.status;
    throw erro;
  }
  return data;
}

export default function ProgramaCulto({ navigation }) {
  const cores = useCores();
  const styles = useEstilos(estilosProgramaCulto);
  const [carregando, setCarregando] = useState(true);
  const [podeVisualizar, setPodeVisualizar] = useState(false);
  const [programa, setPrograma] = useState(null);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  useRealtimeEvents({
    onEscalasAlteradas: () => setTentativa((valor) => valor + 1),
    onProgramasAlterados: () => setTentativa((valor) => valor + 1),
  });

  const partes = useMemo(() => {
    const lista = Array.isArray(programa?.programa_partes)
      ? [...programa.programa_partes]
      : [];
    return lista.sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  }, [programa]);
  const funcoes = partes.filter((parte) => parte.tipo === "funcao");
  const programacao = partes.filter((parte) => parte.tipo === "programacao");

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      setCarregando(true);
      setErro("");
      setPodeVisualizar(false);
      setPrograma(null);

      try {
        const token = await AsyncStorage.getItem("token");
        if (!token) {
          navigation.replace("Login");
          return;
        }

        const headers = { Authorization: `Bearer ${token}` };
        const escalaRes = await fetch(`${API_URL}/me/escalado-hoje`, { headers });
        const escala = await lerResposta(escalaRes);
        if (!ativo) return;

        if (!escala.escalado) {
          setPodeVisualizar(false);
          return;
        }

        setPodeVisualizar(true);
        const programaRes = await fetch(`${API_URL}/programas/hoje`, { headers });
        if (programaRes.status === 404) {
          setPrograma(null);
          return;
        }

        const programaHoje = await lerResposta(programaRes);
        if (ativo) setPrograma(programaHoje);
      } catch (error) {
        if (ativo) setErro(error.message || "Não foi possível carregar a programação.");
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarDados();
    return () => {
      ativo = false;
    };
  }, [navigation, tentativa]);

  if (carregando) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: "center", alignItems: "center" }]} edges={["top"]}>
        <ActivityIndicator size="large" color={cores.BotaoPadrao} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView style={styles.conteudoScroll} contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
      <View style={styles.topo}>
        <Image
          source={require("../../img/Logo Circular.png")}
          style={styles.logo}
        />
        <Text style={styles.titulo}>Programação do Culto</Text>
      </View>

      {erro ? (
        <View style={styles.semPermissao}>
          <MaterialCommunityIcons name="cloud-alert" size={60} color={cores.IconesTema} />
          <Text style={styles.textoBloqueado}>{erro}</Text>
          <TouchableOpacity style={styles.tentarBotao} onPress={() => setTentativa((valor) => valor + 1)}>
            <Text style={styles.textoTentar}>
            Tentar novamente
            </Text>
          </TouchableOpacity>
        </View>
      ) : !podeVisualizar ? (
        <View style={styles.semPermissao}>
          <MaterialCommunityIcons name="lock-outline" size={60} color={cores.IconesTema} />
          <Text style={styles.textoBloqueado}>
            Você não está escalado para o culto de hoje.
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.escalaTexto}>Programação de Hoje:</Text>

          <View style={styles.tabela}>
            <View style={styles.tabelaLinhaHeader}>
              <Text style={styles.tabelaHeaderTexto}>HORÁRIO</Text>
              <Text style={styles.tabelaHeaderTexto}>ATIVIDADE</Text>
            </View>

            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              {!programa || programacao.length === 0 ? (
                <Text style={[styles.tabelaTexto, { padding: 12 }]}>
                  Ainda não há programação publicada para hoje.
                </Text>
              ) : (
                programacao.map((parte) => (
                  <View key={parte.id} style={styles.tabelaLinha}>
                    <Text style={styles.tabelaTexto}>{parte.horario || ""}</Text>
                    <View style={styles.itemPrograma}>
                      <Text style={styles.tabelaTexto}>{parte.titulo}</Text>
                      {!!parte.descricao?.trim() && (
                        <Text style={styles.descricao}>{parte.descricao}</Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>

          {funcoes.length > 0 && (
            <>
              <Text style={styles.escalaTexto}>Funções de Hoje:</Text>
              <View style={styles.tabela}>
                <View style={styles.tabelaLinhaHeader}>
                  <Text style={styles.tabelaHeaderTexto}>FUNÇÃO</Text>
                  <Text style={styles.tabelaHeaderTexto}>RESPONSÁVEL</Text>
                </View>
                <ScrollView style={{ maxHeight: 180 }} showsVerticalScrollIndicator={false}>
                  {funcoes.map((parte) => (
                    <View key={parte.id} style={styles.tabelaLinha}>
                      <Text style={styles.tabelaTexto}>{parte.titulo}</Text>
                      <Text style={styles.tabelaTexto}>{parte.descricao || "A definir"}</Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </>
          )}
        </>
      )}
      </ScrollView>

      <UsuarioInferior navigation={navigation} />
    </SafeAreaView>
  );
}

function estilosProgramaCulto(cores) {
  return {
    container: {
      flex: 1,
      backgroundColor: cores.FundoDeTela,
    },
    conteudoScroll: {
      flex: 1,
    },
    conteudo: {
      paddingBottom: 16,
    },
    topo: {
      backgroundColor: cores.Barras,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 22,
      borderBottomLeftRadius: 18,
      borderBottomRightRadius: 18,
    },
    logo: {
      width: 50,
      height: 50,
      resizeMode: "contain",
      marginBottom: 10,
    },
    titulo: {
      fontSize: 20,
      fontWeight: "bold",
      color: cores.IconesPadrao,
    },
    escalaTexto: {
      marginTop: 20,
      marginHorizontal: 16,
      fontSize: 16,
      fontWeight: "700",
      color: cores.Texto,
    },
    tabela: {
      marginTop: 10,
      marginHorizontal: 14,
      borderRadius: 14,
      overflow: "hidden",
      backgroundColor: cores.FundoTabela,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
    },
    tabelaLinhaHeader: {
      flexDirection: "row",
      backgroundColor: cores.Barras,
      padding: 12,
    },
    tabelaLinha: {
      flexDirection: "row",
      padding: 12,
      borderBottomWidth: 1,
      borderBottomColor: cores.ListasBordas,
      alignItems: "flex-start",
    },
    tabelaHeaderTexto: {
      flex: 1,
      fontWeight: "bold",
      color: cores.IconesPadrao,
      textAlign: "left",
      fontSize: 13,
      lineHeight: 19,
    },
    tabelaTexto: {
      flex: 1,
      textAlign: "center",
      fontSize: 12,
      color: cores.Titulo,
    },
    itemPrograma: {
      flex: 1,
    },
    descricao: {
      color: cores.Texto,
      fontSize: 11,
      textAlign: "left",
      marginTop: 5,
      lineHeight: 17,
    },
    semPermissao: {
      margin: 16,
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
      borderRadius: 16,
      backgroundColor: cores.FundoCard,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
    },
    textoBloqueado: {
      marginTop: 15,
      textAlign: "center",
      fontSize: 14,
      color: cores.Texto,
    },
    textoTentar: {
      color: cores.IconesTema,
      fontWeight: "bold",
    },
    tentarBotao: {
      marginTop: 12,
      minHeight: 44,
      paddingHorizontal: 12,
      alignItems: "center",
      justifyContent: "center",
    },
  };
}
