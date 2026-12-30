import { useState } from "react";
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Animated,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import axios from "axios";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCores, useEstilos } from "./estilos/cores";
import { SafeAreaView } from "react-native-safe-area-context";
import ModalFeedback from "./componentes/ModalFeedback";

export default function Login({ navigation }) {
  const cores = useCores();
  const styles = useEstilos(estilosLogin);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const scaleAnim = useState(new Animated.Value(1))[0];

  const [modalSucesso, setModalSucesso] = useState(false);
  const [usuarioNome, setUsuarioNome] = useState("");

  const [modalErro, setModalErro] = useState(false);
  const [erroMensagem, setErroMensagem] = useState("");

  const animarBotao = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.85,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  async function login() {
    if (!email || !senha) {
      mostrarErro("Preencha todos os campos.");
      return;
    }

    try {
      // ✅ Lê o token salvo pelo App.js no AsyncStorage
      let fcm_token = null;
      try {
        fcm_token = await AsyncStorage.getItem("fcm_token");
      } catch (e) {
        console.warn("Não foi possível obter o token FCM:", e.message);
      }

      const response = await axios.post(
        "https://agendas-escalas-iasd-backend.onrender.com/api/login",
        {
          email,
          senha,
          fcm_token,
        }
      );

      const { token, user: usuario } = response.data;

      await AsyncStorage.setItem("usuarioLogado", JSON.stringify(usuario));
      await AsyncStorage.setItem("token", token);

      // Fecha a corrida em que a pessoa entra antes de terminar o registro do FCM.
      if (!fcm_token) {
        const { registrarPush } = require("./utils/notificacoes");
        registrarPush().catch((erro) => {
          console.warn("Não foi possível registrar notificações neste momento:", erro.message);
        });
      }

      setUsuarioNome(usuario.nome);
      setModalSucesso(true);

      setTimeout(() => {
        setModalSucesso(false);
        if (usuario.tipo === "adm") {
          navigation.replace("InicioAdm");
        } else {
          navigation.replace("InicioUsuario");
        }
      }, 2000);

    } catch (error) {
      console.log("ERRO LOGIN:", error?.response?.data || error.message);
      mostrarErro("Email ou senha incorretos.");
    }
  }

  const mostrarErro = (mensagem) => {
    setErroMensagem(mensagem);
    setModalErro(true);
    setTimeout(() => setModalErro(false), 1000);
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
      <Image source={require("../img/Logo Circular.png")} style={styles.logo} resizeMode="contain" />
      <Text style={styles.titulo}>Login</Text>
      <Text style={styles.subtitulo}>Faça login para acessar o aplicativo</Text>

      <Text style={styles.label}>EMAIL</Text>
      <TextInput
        style={styles.input}
        placeholder="testes123@gmail.com"
        placeholderTextColor={cores.InputPlaceholder}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <Text style={styles.label}>SENHA</Text>
      <View style={styles.senhaContainer}>
        <TextInput
          style={styles.senhaInput}
          placeholder="******"
          placeholderTextColor={cores.InputPlaceholder}
          secureTextEntry={!senhaVisivel}
          value={senha}
          onChangeText={setSenha}
        />
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <TouchableOpacity
            style={styles.olhoBotao}
            onPress={() => {
              setSenhaVisivel(!senhaVisivel);
              animarBotao();
            }}
          >
            <Feather
              name={senhaVisivel ? "eye" : "eye-off"}
              size={20}
              color={cores.Icones}
            />
          </TouchableOpacity>
        </Animated.View>
      </View>

      <TouchableOpacity
        onPress={() => navigation.navigate("RecuperacaoSenha")}
        style={{ alignSelf: "flex-start" }}
      >
        <Text style={styles.esqueciSenha}>ESQUECEU A SENHA?</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao} onPress={login}>
        <Text style={styles.botaoTexto}>Entrar</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("CriarConta")}>
        <Text style={styles.criarConta}>CRIAR CONTA</Text>
      </TouchableOpacity>
      </View>
      </ScrollView>
      </KeyboardAvoidingView>

      <ModalFeedback
        visible={modalSucesso}
        tipo="sucesso"
        mensagem={`Bem-vindo(a), ${usuarioNome}!`}
      />
      <ModalFeedback visible={modalErro} mensagem={erroMensagem} />
    </SafeAreaView>
  );
}

function estilosLogin(cores) {
  return {
  container: {
    flex: 1,
    backgroundColor: cores.FundoDeTela,
  },
  teclado: {
    flex: 1,
  },
  conteudo: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  formulario: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    backgroundColor: cores.FundoCard,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    borderWidth: 1,
    borderColor: cores.ListasBordas,
  },
  logo: {
    width: 76,
    height: 76,
    alignSelf: "center",
    marginBottom: 18,
    borderRadius: 38,
  },
  titulo: {
    fontSize: 29,
    fontWeight: "bold",
    color: cores.Titulo,
    marginBottom: 6,
    textAlign: "center",
  },
  subtitulo: {
    fontSize: 14,
    color: cores.Subtitulo,
    marginBottom: 26,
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
    color: cores.Titulo,
  },
  senhaContainer: {
    borderWidth: 1,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cores.FundoInput,
    borderColor: cores.InputBorda,
    paddingHorizontal: 15,
    minHeight: 52,
    marginBottom: 18,
    borderRadius: 14,
  },
  senhaInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
    color: cores.Titulo,
  },
  olhoBotao: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  esqueciSenha: {
    fontSize: 12,
    fontWeight: "700",
    color: cores.BotaoPadrao,
    marginBottom: 22,
    paddingVertical: 6,
  },
  botao: {
    backgroundColor: cores.BotaoPadrao,
    minHeight: 52,
    padding: 15,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
  },
  botaoTexto: {
    color: cores.BotaoTexto,
    fontWeight: "bold",
    fontSize: 16,
  },
  criarConta: {
    marginTop: 18,
    paddingVertical: 10,
    fontSize: 13,
    color: cores.Titulo,
    fontWeight: "500",
    letterSpacing: 1,
  },
  };
}
