import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import UsuarioInferior from "../barras/usuarioinferior";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";

const API_URL = "https://agendas-escalas-iasd-backend.onrender.com/api";

function formatarData(data) {
  if (!data) return "";
  const [ano, mes, dia] = String(data).slice(0, 10).split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : String(data);
}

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

  return (
    <View style={styles.container}>
      <View style={styles.topo}>
        <Image
          source={require("../../img/Logo Circular.png")}
          style={styles.logo}
        />
        <Text style={styles.titulo}>Programação do Culto</Text>
      </View>

      {carregando ? (
        <View style={styles.estado}>
          <ActivityIndicator size="large" color={cores.BotaoPadrao} />
          <Text style={styles.estadoTexto}>Carregando programação...</Text>
        </View>
      ) : erro ? (
        <View style={styles.estado}>
          <MaterialIcons name="cloud-off" size={52} color={cores.IconesPadrao} />
          <Text style={styles.estadoTexto}>{erro}</Text>
          <TouchableOpacity
            style={styles.botaoTentar}
            onPress={() => setTentativa((valor) => valor + 1)}
          >
            <Text style={styles.botaoTentarTexto}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : !podeVisualizar ? (
        <View style={styles.estado}>
          <MaterialIcons name="lock" size={52} color={cores.IconesPadrao} />
          <Text style={styles.estadoTexto}>
            Você não está escalado para o culto de hoje.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.conteudo}
          contentContainerStyle={styles.conteudoInterno}
        >
          {programa ? (
            <>
              <View style={styles.cartaoCulto}>
                <Text style={styles.tipoCulto}>{programa.tipo || "Culto de hoje"}</Text>
                <Text style={styles.dataCulto}>{formatarData(programa.data)}</Text>
              </View>

              {funcoes.length > 0 && (
                <View style={styles.secao}>
                  <Text style={styles.tituloSecao}>Quem atua hoje</Text>
                  {funcoes.map((parte) => (
                    <View key={parte.id} style={styles.cartaoFuncao}>
                      <Text style={styles.nomeFuncao}>{parte.titulo}</Text>
                      <Text style={styles.descricao}>
                        {parte.descricao?.trim() || "A definir"}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.secao}>
                <Text style={styles.tituloSecao}>Ordem do culto</Text>
                {programacao.length === 0 ? (
                  <Text style={styles.vazio}>
                    Ainda não há momentos cadastrados para este culto.
                  </Text>
                ) : (
                  programacao.map((parte) => (
                    <View key={parte.id} style={styles.cartaoMomento}>
                      <View style={styles.horarioBox}>
                        <Text style={styles.horario}>
                          {parte.horario?.trim() || "--:--"}
                        </Text>
                      </View>
                      <View style={styles.detalheMomento}>
                        <Text style={styles.nomeMomento}>{parte.titulo}</Text>
                        {!!parte.descricao?.trim() && (
                          <Text style={styles.descricao}>{parte.descricao}</Text>
                        )}
                      </View>
                    </View>
                  ))
                )}
              </View>
            </>
          ) : (
            <View style={styles.vazio}>
              <Text style={styles.descricao}>
                Ainda não há programação publicada para hoje.
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      <UsuarioInferior navigation={navigation} />
    </View>
  );
}

function estilosProgramaCulto(cores) {
  return {
    container: {
      flex: 1,
      backgroundColor: cores.FundoDeTela,
    },
    topo: {
      backgroundColor: cores.Barras,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 24,
      borderBottomLeftRadius: 20,
      borderBottomRightRadius: 20,
    },
    logo: {
      width: 50,
      height: 50,
      resizeMode: "contain",
      marginBottom: 8,
    },
    titulo: {
      fontSize: 16,
      fontWeight: "bold",
      color: cores.IconesPadrao,
    },
    conteudo: {
      flex: 1,
    },
    conteudoInterno: {
      padding: 14,
      paddingBottom: 24,
    },
    cartaoCulto: {
      backgroundColor: cores.FundoTabela,
      borderRadius: 12,
      padding: 16,
      marginBottom: 18,
    },
    tipoCulto: {
      color: cores.Titulo,
      fontSize: 18,
      fontWeight: "bold",
    },
    dataCulto: {
      color: cores.Texto,
      marginTop: 4,
      fontSize: 13,
    },
    secao: {
      marginBottom: 20,
    },
    tituloSecao: {
      color: cores.Texto,
      fontSize: 15,
      fontWeight: "bold",
      marginBottom: 9,
    },
    cartaoFuncao: {
      backgroundColor: cores.FundoTabela,
      borderRadius: 10,
      padding: 12,
      marginBottom: 8,
      borderLeftWidth: 3,
      borderLeftColor: cores.BotaoPadrao,
    },
    nomeFuncao: {
      color: cores.Titulo,
      fontWeight: "bold",
      fontSize: 13,
      marginBottom: 4,
    },
    cartaoMomento: {
      flexDirection: "row",
      alignItems: "flex-start",
      backgroundColor: cores.FundoTabela,
      borderRadius: 10,
      padding: 12,
      marginBottom: 8,
    },
    horarioBox: {
      width: 55,
      paddingTop: 2,
    },
    horario: {
      color: cores.BotaoPadrao,
      fontWeight: "bold",
      fontSize: 13,
    },
    detalheMomento: {
      flex: 1,
    },
    nomeMomento: {
      color: cores.Titulo,
      fontWeight: "bold",
      fontSize: 13,
      marginBottom: 4,
    },
    descricao: {
      color: cores.Texto,
      fontSize: 12,
      lineHeight: 18,
    },
    vazio: {
      color: cores.Texto,
      backgroundColor: cores.FundoTabela,
      borderRadius: 10,
      padding: 14,
      fontSize: 13,
    },
    estado: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    estadoTexto: {
      marginTop: 12,
      textAlign: "center",
      fontSize: 14,
      lineHeight: 20,
      color: cores.Texto,
    },
    botaoTentar: {
      backgroundColor: cores.BotaoPadrao,
      borderRadius: 8,
      marginTop: 16,
      paddingHorizontal: 18,
      paddingVertical: 10,
    },
    botaoTentarTexto: {
      color: cores.IconesPadrao,
      fontWeight: "bold",
      fontSize: 13,
    },
  };
}
