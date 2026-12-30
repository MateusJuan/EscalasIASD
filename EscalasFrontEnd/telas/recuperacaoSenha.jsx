import axios from "axios";
import { useState } from "react";
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useCores, useEstilos } from "./estilos/cores";
import { SafeAreaView } from "react-native-safe-area-context";
import ModalFeedback from "./componentes/ModalFeedback";

export default function RecuperacaoSenha({ navigation }) {
  const cores = useCores();
  const styles = useEstilos(estilosRecuperacao);
  const [email, setEmail] = useState("");

  // Modais
  const [modalSucesso, setModalSucesso] = useState(false);
  const [modalErro, setModalErro] = useState(false);
  const [erroMensagem, setErroMensagem] = useState("");

  const enviarRecuperacao = async () => {
    if (!email) {
      mostrarErro("Por favor, informe seu e-mail.");
      return;
    }

    try {
      await axios.post(
        "https://agendas-escalas-iasd-backend.onrender.com/api/resetar-senha",
        { email }
      );

      // Exibe modal de sucesso
      setModalSucesso(true);

      setTimeout(() => {
        setModalSucesso(false);
        navigation.navigate("Login");
      }, 2000);
    } catch (error) {
      console.error("Erro ao enviar recuperação de senha:", error);
      const errorMsg =
        error?.response?.data?.error || "Erro ao enviar a nova senha.";
      mostrarErro(errorMsg);
    }
  };

  const mostrarErro = (mensagem) => {
    setErroMensagem(mensagem);
    setModalErro(true);
    setTimeout(() => setModalErro(false), 2000);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.teclado}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
      <ScrollView
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.formulario}>

      <TouchableOpacity
        style={styles.voltarBotao}
        onPress={() => navigation.goBack()}
      >
        <Feather name="arrow-left" size={24} color={cores.Titulo} />
      </TouchableOpacity>

      <Image source={require("../img/Logo Circular.png")} style={styles.logo} resizeMode="contain" />
      <Text style={styles.titulo}>Recuperar Senha</Text>
      <Text style={styles.subtitulo}>
        Digite seu e-mail para receber uma nova senha
      </Text>

      <Text style={styles.label}>EMAIL</Text>
      <TextInput
        style={styles.input}
        placeholder="seuemail@gmail.com"
        placeholderTextColor={cores.InputPlaceholder}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TouchableOpacity style={styles.botao} onPress={enviarRecuperacao}>
        <Text style={styles.textoBotao}>Enviar Nova Senha</Text>
      </TouchableOpacity>
      </View>
      </ScrollView>
      </KeyboardAvoidingView>

      <ModalFeedback
        visible={modalSucesso}
        tipo="sucesso"
        mensagem="Uma nova senha foi enviada para seu e-mail!"
      />
      <ModalFeedback visible={modalErro} mensagem={erroMensagem} />
    </SafeAreaView>
  );
}

function estilosRecuperacao(cores) {
  return {
  voltarBotao: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 10,
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: "center",
  },
  container: {
    flex: 1,
    backgroundColor: cores.FundoDeTela,
  },
  teclado: {
    flex: 1,
  },
  conteudo: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  formulario: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: cores.FundoCard,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: cores.ListasBordas,
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  logo: {
    width: 70,
    height: 70,
    alignSelf: "center",
    marginBottom: 16,
    borderRadius: 35,
  },
  titulo: {
    fontSize: 26,
    fontWeight: "bold",
    color: cores.Titulo,
    marginBottom: 5,
  },
  subtitulo: {
    fontSize: 14,
    color: cores.Subtitulo,
    marginBottom: 24,
    textAlign: "center",
  },
  label: {
    alignSelf: "flex-start",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.7,
    color: cores.TextoSecundario,
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    width: "100%",
    backgroundColor: cores.FundoInput,
    borderColor: cores.InputBorda,
    paddingHorizontal: 15,
    minHeight: 52,
    paddingVertical: 12,
    marginBottom: 18,
    fontSize: 15,
    borderRadius: 14,
    color: cores.InputTexto,
  },
  botao: {
    backgroundColor: cores.BotaoPadrao,
    minHeight: 52,
    paddingVertical: 14,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
  },
  textoBotao: {
    color: cores.BotaoTexto,
    fontWeight: "bold",
    fontSize: 16,
  },
  };
}
