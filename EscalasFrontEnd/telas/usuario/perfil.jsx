import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { MaskedTextInput } from "react-native-mask-text";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import UsuarioInferior from "../barras/usuarioinferior";
import PainelPerfil from "../componentes/PainelPerfil";
import SeletorTema from "../componentes/SeletorTema";
import axios from "axios";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCores, useEstilos } from "../estilos/cores";
import ModalFeedback from "../componentes/ModalFeedback";

function formatarDataNascimento(valor) {
  const texto = String(valor || "").trim();
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return br ? `${br[1]}/${br[2]}/${br[3]}` : texto;
}

function formatarDataNascimentoParaApi(valor) {
  const br = String(valor || "").trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return br ? `${br[3]}-${br[2]}-${br[1]}` : valor;
}

export default function Perfil({ navigation }) {
  const cores = useCores();
  const styles = useEstilos(estilosPerfil);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modais
  const [modalVisible, setModalVisible] = useState(false);
  const [confirmarExcluir, setConfirmarExcluir] = useState(false);
  const [confirmarSair, setConfirmarSair] = useState(false);
  const [modalSucesso, setModalSucesso] = useState(false);
  const [modalErro, setModalErro] = useState(false);
  const [erroMensagem, setErroMensagem] = useState("");

  // Campos de edição
  const [nomeEdit, setNomeEdit] = useState("");
  const [emailEdit, setEmailEdit] = useState("");
  const [dataNascimentoEdit, setDataNascimentoEdit] = useState("");
  const [senhaEdit, setSenhaEdit] = useState("");
  const [confirmaSenhaEdit, setConfirmaSenhaEdit] = useState("");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [confirmaSenhaVisivel, setConfirmaSenhaVisivel] = useState(false);
  const [igrejaEdit, setIgrejaEdit] = useState("");

  const carregarUsuario = async () => {
    try {
      const jsonValue = await AsyncStorage.getItem("usuarioLogado");
      if (jsonValue != null) {
        const usuario = JSON.parse(jsonValue);
        setUser(usuario);
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: "Login" }],
        });
      }
    } catch (e) {
      console.error("Erro ao carregar usuário:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarUsuario();
  }, []);

  const abrirModalEdicao = () => {
    if (user) {
      setNomeEdit(user.nome || "");
      setEmailEdit(user.email || "");
      setIgrejaEdit(user.igreja || "");
      setDataNascimentoEdit(formatarDataNascimento(user.dataNascimento));
      setSenhaEdit("");
      setConfirmaSenhaEdit("");
      setSenhaVisivel(false);
      setConfirmaSenhaVisivel(false);
      setModalVisible(true);
    }
  };

  const validarEmail = (email) => {
    const regex = /\S+@\S+\.\S+/;
    return regex.test(email);
  };

  const mostrarErro = (mensagem) => {
    setErroMensagem(mensagem);
    setModalErro(true);
    setTimeout(() => setModalErro(false), 1000);
  };

  const mostrarSucesso = (mensagem = "Ação realizada com sucesso.") => {
    setErroMensagem(mensagem); // Reaproveita o mesmo campo de mensagem
    setModalSucesso(true);
    setTimeout(() => setModalSucesso(false), 1000);
  };

  const salvarEdicao = async () => {
    if (!nomeEdit.trim() || !emailEdit.trim() || !igrejaEdit.trim() || !dataNascimentoEdit.trim()) {
      mostrarErro("Preencha todos os campos obrigatórios.");
      return;
    }
    if (!validarEmail(emailEdit)) {
      mostrarErro("Email inválido.");
      return;
    }
    if (senhaEdit !== confirmaSenhaEdit) {
      mostrarErro("As senhas não coincidem.");
      return;
    }

    try {
      const response = await axios.put(
        `https://agendas-escalas-iasd-backend.onrender.com/api/usuarios/${user.id}`,
        {
          nome: nomeEdit,
          email: emailEdit,
          dataNascimento: formatarDataNascimentoParaApi(dataNascimentoEdit),
          igreja: igrejaEdit,
          senha: senhaEdit ? senhaEdit : user.senha,
        }
      );

      if (response.status === 200) {
        const usuarioAtualizado = response.data;
        setUser(usuarioAtualizado);
        await AsyncStorage.setItem("usuarioLogado", JSON.stringify(usuarioAtualizado));
        setModalVisible(false);
        mostrarSucesso("Dados atualizados com sucesso!");
      }
    } catch (error) {
      console.error(error);
      mostrarErro("Erro ao atualizar os dados.");
    }
  };

  const excluirConta = () => setConfirmarExcluir(true);
  const handleLogout = () => setConfirmarSair(true);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: "center" }]}>
        <ActivityIndicator size="large" color={cores.IconesTema} />
      </SafeAreaView>
    );
  }
//Logout
const fazerLogout = async () => {
  setConfirmarSair(false);

  await AsyncStorage.multiRemove([
    "usuarioLogado",
    "token",
    "ultimaEscalaId",
  ]);

  navigation.reset({
    index: 0,
    routes: [{ name: "Login" }],
  });
};

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView style={styles.profileScroll} contentContainerStyle={styles.conteudo} showsVerticalScrollIndicator={false}>
        <Text style={styles.tituloPagina}>Meu perfil</Text>
        <Text style={styles.subtituloPagina}>Sua conta no EscalasIASD</Text>
        <PainelPerfil
          nome={user?.nome}
          avatar={user?.avatar}
          email={user?.email}
          dataNascimento={formatarDataNascimento(user?.dataNascimento)}
          igreja={user?.igreja}
          ministerio={user?.ministerio}
        />
        <SeletorTema />


        <TouchableOpacity style={styles.botaoEditar} onPress={abrirModalEdicao}>
          <MaterialCommunityIcons name="account-edit" size={20} color={cores.IconesPadrao} />
          <Text style={styles.botaoTexto}>Editar Conta</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color={cores.IconesTema} />
          <Text style={styles.logoutText}>Sair</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.botaoExcluir} onPress={excluirConta}>
          <MaterialCommunityIcons name="delete-outline" size={20} color={cores.ModalErro} />
          <Text style={styles.deleteText}>Excluir conta</Text>
        </TouchableOpacity>
        {/*<Text
          style={styles.rodapeTexto}
          onPress={() =>
            Linking.openURL("https://escalas-web.vercel.app/")
          }
        >
          Nosso Site é https://escalas-web.vercel.app/, mas ele ainda está em desenvolvimento!
        </Text>*/}
      </ScrollView>

      {/* Modal de edição */}
      <Modal visible={modalVisible} animationType="fade" transparent statusBarTranslucent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackground}>
          <KeyboardAvoidingView style={styles.modalKeyboard} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.modalContainer}>
            <ScrollView contentContainerStyle={styles.modalConteudo} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeading}>
                <Text style={styles.modalTitle}>Editar conta</Text>
                <Text style={styles.modalSubtitle}>Atualize seus dados e salve as alterações.</Text>
              </View>

              <Text style={styles.label}>Nome</Text>
              <TextInput style={styles.input} value={nomeEdit} onChangeText={setNomeEdit} />

              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                value={emailEdit}
                onChangeText={setEmailEdit}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.label}>Igreja</Text>
              <TextInput
                style={styles.input}
                value={igrejaEdit}
                onChangeText={setIgrejaEdit}
                placeholder="Informe sua igreja"
                placeholderTextColor={cores.InputPlaceholder}
              />

              <Text style={styles.label}>Data de Nascimento</Text>
              <MaskedTextInput
                mask="99/99/9999"
                style={styles.input}
                value={dataNascimentoEdit}
                onChangeText={setDataNascimentoEdit}
                placeholder="DD/MM/AAAA"
                placeholderTextColor={cores.InputPlaceholder}
                keyboardType="numeric"
                maxLength={10}
              />

              <Text style={styles.label}>Nova Senha</Text>
              <View style={styles.inputSenhaContainer}>
                <TextInput
                  style={styles.inputSenha}
                  value={senhaEdit}
                  onChangeText={setSenhaEdit}
                  placeholder="********"
                  secureTextEntry={!senhaVisivel}
                />
                <TouchableOpacity onPress={() => setSenhaVisivel(!senhaVisivel)}>
                  <View style={styles.olhoBotao}>
                    <Feather name={senhaVisivel ? "eye" : "eye-off"} size={20} color={cores.Icones} />
                  </View>
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>Confirmar Senha</Text>
              <View style={styles.inputSenhaContainer}>
                <TextInput
                  style={styles.inputSenha}
                  value={confirmaSenhaEdit}
                  onChangeText={setConfirmaSenhaEdit}
                  placeholder="********"
                  secureTextEntry={!confirmaSenhaVisivel}
                />
                <TouchableOpacity onPress={() => setConfirmaSenhaVisivel(!confirmaSenhaVisivel)}>
                  <View style={styles.olhoBotao}>
                    <Feather name={confirmaSenhaVisivel ? "eye" : "eye-off"} size={20} color={cores.Icones} />
                  </View>
                </TouchableOpacity>
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: cores.Barras }]}
                  onPress={salvarEdicao}
                >
                  <Text style={styles.modalButtonText}>Salvar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.modalButtonTextSecondary}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Modal de confirmação - logout */}
      <Modal visible={confirmarSair} transparent animationType="fade">
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Sair da conta?</Text>
            <Text style={{ textAlign: "center", marginBottom: 20, color: cores.Texto }}>
              Deseja realmente sair do aplicativo?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: cores.Barras }]}
                onPress={fazerLogout}
              >
                <Text style={styles.modalButtonText}>Sair</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setConfirmarSair(false)}
              >
                <Text style={styles.modalButtonTextSecondary}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal de confirmação - excluir conta */}
      <Modal visible={confirmarExcluir} transparent animationType="fade">
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Excluir Conta</Text>
            <Text style={{ textAlign: "center", marginBottom: 20, color: cores.Texto }}>
              Tem certeza que deseja excluir sua conta? Esta ação não poderá ser desfeita.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: cores.ModalErro }]}
                onPress={async () => {
                  try {
                    await axios.delete(
                      `https://agendas-escalas-iasd-backend.onrender.com/api/usuarios/${user.id}`
                    );
                    await AsyncStorage.removeItem("usuarioLogado");
                    setConfirmarExcluir(false);
                    navigation.reset({
                      index: 0,
                      routes: [{ name: "Login" }],
                    });
                  } catch (error) {
                    console.error(error);
                    mostrarErro("Erro ao excluir conta.");
                  }
                }}
              >
                <Text style={styles.modalButtonText}>Excluir</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setConfirmarExcluir(false)}
              >
                <Text style={styles.modalButtonTextSecondary}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ModalFeedback visible={modalSucesso} tipo="sucesso" mensagem={erroMensagem} />
      <ModalFeedback visible={modalErro} mensagem={erroMensagem} />

      <UsuarioInferior navigation={navigation} />
    </SafeAreaView>
  );
}

function estilosPerfil(cores) {
  return {
  container: {
    flex: 1,
    backgroundColor: cores.FundoDeTela,
    alignItems: "center",
    paddingTop: 12,
  },
  conteudo: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 24,
  },
  profileScroll: {
    flex: 1,
    width: "100%",
  },
  tituloPagina: {
    color: cores.Titulo,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
  },
  subtituloPagina: {
    color: cores.TextoSecundario,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  botaoEditar: {
    backgroundColor: cores.BotaoPadrao,
    width: "100%",
    minHeight: 54,
    paddingVertical: 13,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    elevation: 2,
  },
  botaoExcluir: {
    backgroundColor: cores.FundoCard,
    minHeight: 50,
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    gap: 10,
    width: "100%",
    borderWidth: 1,
    borderColor: cores.ModalErro,
  },
  botaoTexto: {
    color: cores.BotaoTexto,
    fontSize: 15,
    fontWeight: "700",
  },
  deleteText: {
    color: cores.ModalErro,
    fontSize: 14,
    fontWeight: "700",
  },
  logoutButton: {
    flexDirection: "row",
    backgroundColor: cores.FundoCard,
    minHeight: 50,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: "center",
    width: "100%",
    justifyContent: "center",
    marginTop: 9,
    gap: 10,
    borderWidth: 1,
    borderColor: cores.InputBorda,
  },
  logoutText: {
    color: cores.Titulo,
    fontSize: 14,
    fontWeight: "700",
  },
  modalBackground: {
    flex: 1,
    backgroundColor: cores.ModalFundo,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalKeyboard: {
    width: "100%",
    maxWidth: 500,
    maxHeight: "90%",
    justifyContent: "center",
  },
  modalContainer: {
    width: "100%",
    backgroundColor: cores.ModalContainer,
    borderRadius: 22,
    padding: 22,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: cores.ListasBordas,
  },
  modalConteudo: {
    paddingBottom: 4,
  },
  modalHeading: {
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: cores.Titulo,
  },
  modalSubtitle: {
    marginTop: 5,
    color: cores.TextoSecundario,
    fontSize: 13,
    lineHeight: 18,
  },
  label: {
    fontSize: 14,
    color: cores.Texto,
    marginTop: 10,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: cores.InputBorda,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 16,
    color: cores.InputTexto,
    backgroundColor: cores.FundoInput,
    marginTop: 5,
  },
  inputSenhaContainer: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: cores.InputBorda,
    borderRadius: 12,
    paddingHorizontal: 15,
    marginTop: 5,
    backgroundColor: cores.FundoInput,
  },
  inputSenha: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 16,
    color: cores.InputTexto,
  },
  olhoBotao: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 25,
  },
  modalButton: {
    flex: 1,
    minHeight: 48,
    marginHorizontal: 5,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalButtonSecondary: {
    backgroundColor: cores.FundoInput,
    borderWidth: 1,
    borderColor: cores.InputBorda,
  },
  modalButtonText: {
    color: cores.BotaoTexto,
    fontWeight: "bold",
    fontSize: 16,
  },
  modalButtonTextSecondary: {
    color: cores.Titulo,
    fontWeight: "bold",
    fontSize: 16,
  },
  rodapeTexto: {
    fontSize: 14,
    color: cores.Texto,
    textAlign: "center",
    marginTop: 20,
  },
  };
}
