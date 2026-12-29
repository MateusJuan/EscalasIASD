import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import UsuarioInferior from "../barras/usuarioinferior";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos } from "../estilos/cores";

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
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={cores.BotaoPadrao} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topo}>
        <Image
          source={require("../../img/Logo Circular.png")}
          style={styles.logo}
        />
        <Text style={styles.titulo}>Programação do Culto</Text>
      </View>

      {erro ? (
        <View style={styles.semPermissao}>
          <MaterialIcons name="cloud-off" size={60} color={cores.IconesPadrao} />
          <Text style={styles.textoBloqueado}>{erro}</Text>
          <Text style={styles.textoTentar} onPress={() => setTentativa((valor) => valor + 1)}>
            Tentar novamente
          </Text>
        </View>
      ) : !podeVisualizar ? (
        <View style={styles.semPermissao}>
          <MaterialIcons name="lock" size={60} color={cores.IconesPadrao} />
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

            <ScrollView style={{ maxHeight: 300 }}>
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
                <ScrollView style={{ maxHeight: 180 }}>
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
      paddingVertical: 30,
      borderBottomLeftRadius: 20,
      borderBottomRightRadius: 20,
    },
    logo: {
      width: 50,
      height: 50,
      resizeMode: "contain",
      marginBottom: 10,
    },
    titulo: {
      fontSize: 16,
      fontWeight: "bold",
      color: cores.IconesPadrao,
    },
    escalaTexto: {
      marginTop: 20,
      marginLeft: 15,
      fontSize: 14,
      fontWeight: "500",
      color: cores.Texto,
    },
    tabela: {
      marginTop: 10,
      marginHorizontal: 10,
      borderRadius: 8,
      overflow: "hidden",
      backgroundColor: cores.FundoTabela,
    },
    tabelaLinhaHeader: {
      flexDirection: "row",
      backgroundColor: cores.Barras,
      padding: 8,
    },
    tabelaLinha: {
      flexDirection: "row",
      padding: 8,
      borderBottomWidth: 1,
      borderBottomColor: cores.ListasBordas,
    },
    tabelaHeaderTexto: {
      flex: 1,
      fontWeight: "bold",
      color: cores.IconesPadrao,
      textAlign: "center",
      fontSize: 12,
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
      textAlign: "center",
      marginTop: 3,
    },
    semPermissao: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    textoBloqueado: {
      marginTop: 15,
      textAlign: "center",
      fontSize: 14,
      color: cores.Texto,
    },
    textoTentar: {
      marginTop: 12,
      color: cores.IconesTema,
      fontWeight: "bold",
    },
  };
}
