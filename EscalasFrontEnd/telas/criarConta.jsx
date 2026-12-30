import { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
} from "react-native";
import { MaskedTextInput } from "react-native-mask-text";
import axios from "axios";
import { Feather } from "@expo/vector-icons";
import { useCores, useEstilos } from "./estilos/cores";
import { SafeAreaView } from "react-native-safe-area-context";
import ModalFeedback from "./componentes/ModalFeedback";

export default function CriarConta({ navigation }) {
  const cores = useCores();
  const styles = useEstilos(estilosCriarConta);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [igreja, setIgreja] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [carregando, setCarregando] = useState(false);
  

  // Ministérios
  const [ministerios, setMinisterios] = useState([]);
  const [buscaMinisterio, setBuscaMinisterio] = useState("");
  const [ministerioSelecionado, setMinisterioSelecionado] = useState(null);

  // Modal de sucesso
  const [modalSucesso, setModalSucesso] = useState(false);

  // Modal de erro
  const [modalErro, setModalErro] = useState(false);
  const [erroMensagem, setErroMensagem] = useState("");

  // Igrejas
const [igrejas, setIgrejas] = useState([]);
const [buscaIgreja, setBuscaIgreja] = useState("");
const [igrejaSelecionada, setIgrejaSelecionada] = useState(null);


  const mostrarErro = (mensagem) => {
    setErroMensagem(mensagem);
    setModalErro(true);
    setTimeout(() => setModalErro(false), 1000);
  };

  const mostrarSucesso = () => {
    setModalSucesso(true);
    setTimeout(() => {
      setModalSucesso(false);
      navigation.navigate("Login");
    }, 1000);
  };

  // === Buscar ministérios conforme digita ===
  useEffect(() => {
    async function carregarMinisterios() {
      if (!buscaMinisterio) {
        setMinisterios([]);
        return;
      }
      try {
        const res = await fetch(
          `https://agendas-escalas-iasd-backend.onrender.com/api/ministerios?search=${buscaMinisterio}`
        );
        if (!res.ok) return;
        const data = await res.json();
        setMinisterios(data);
      } catch (e) {
        console.error("Erro ao buscar ministérios:", e);
      }
    }
    carregarMinisterios();
  }, [buscaMinisterio]);

  // === Buscar igrejas conforme digita ===
  useEffect(() => {
    async function carregarIgrejas() {
      if (!buscaIgreja) {
        setIgrejas([]);
        return;
      }

      try {
        const res = await fetch(
          `https://agendas-escalas-iasd-backend.onrender.com/api/igrejas?search=${buscaIgreja}`
        );
        if (!res.ok) return;

        const data = await res.json();
        setIgrejas(data);
      } catch (e) {
        console.error("Erro ao buscar igrejas:", e);
      }
    }

    carregarIgrejas();
  }, [buscaIgreja]);


  const handleEnviar = async () => {
    if (!nome || !email || !senha || !buscaIgreja || !dataNascimento) {
      mostrarErro("Preencha todos os campos.");
      return;
    }

    const ministerioFinal = ministerioSelecionado
      ? ministerioSelecionado.ministerio
      : buscaMinisterio;

    if (!ministerioFinal) {
      mostrarErro("Selecione ou digite um ministério.");
      return;
    }

    let dataFormatada = dataNascimento;
    if (dataNascimento.includes("/")) {
      const [dia, mes, ano] = dataNascimento.split("/");
      dataFormatada = `${ano}-${mes}-${dia}`;
    }

    try {
      setCarregando(true);

      console.log({
        nome,
        email,
        senha,
        dataNascimento,
        ministerio: ministerioFinal,
        igreja_id: igrejaSelecionada?.id,
        igreja_nome: buscaIgreja,
      });


      await axios.post(
        "https://agendas-escalas-iasd-backend.onrender.com/api/usuarios",
        {
          nome,
          email,
          senha,
          dataNascimento: dataFormatada,
          ministerio: ministerioFinal,

          // 🔥 IGREJA CORRETA
          igreja_id: igrejaSelecionada ? igrejaSelecionada.id : null,
          igreja_nome: igrejaSelecionada ? null : buscaIgreja,
        }
      );

      mostrarSucesso();
    } catch (error) {
      console.error(error);

      if (error.response?.data?.error) {
        mostrarErro(error.response.data.error);
      } else {
        mostrarErro("Não foi possível criar a conta.");
      }
    } finally {
      setCarregando(false);
    }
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
      <Text style={styles.titulo}>Criar Uma Nova Conta</Text>

      <Text style={styles.label}>NOME</Text>
      <TextInput
        style={styles.input}
        placeholder="Nome Sobrenome"
        placeholderTextColor={cores.InputPlaceholder}
        value={nome}
        onChangeText={setNome}
      />

      <Text style={styles.label}>EMAIL</Text>
      <TextInput
        style={styles.input}
        placeholder="seuemail@gmail.com"
        placeholderTextColor={cores.InputPlaceholder}
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <Text style={styles.label}>SENHA</Text>
      <View style={styles.senhaContainer}>
        <TextInput
          style={styles.senhaInput}
          placeholder="**********"
          placeholderTextColor={cores.InputPlaceholder}
          secureTextEntry={!senhaVisivel}
          value={senha}
          onChangeText={setSenha}
        />
        <TouchableOpacity
          onPress={() => setSenhaVisivel(!senhaVisivel)}
          style={styles.olhoBotao}
        >
          <Feather
            name={senhaVisivel ? "eye" : "eye-off"}
            size={20}
            color={cores.Icones}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>DATA DE NASCIMENTO</Text>
      <MaskedTextInput
        mask="99/99/9999"
        style={styles.input}
        placeholder="dd/mm/aaaa"
        placeholderTextColor={cores.InputPlaceholder}
        value={dataNascimento}
        onChangeText={(masked) => setDataNascimento(masked)}
        keyboardType="numeric"
        maxLength={10}
      />

<View>
  <Text style={styles.label}>IGREJA</Text>
  <TextInput
    style={styles.input}
    placeholder="Digite ou pesquise igreja"
    placeholderTextColor={cores.InputPlaceholder}
    value={buscaIgreja}
    onChangeText={(text) => {
      setBuscaIgreja(text);
      setIgrejaSelecionada(null);
    }}
  />

  {igrejas.length > 0 && (
    <FlatList
      data={igrejas}
      keyExtractor={(item) => String(item.id)}
      style={styles.listaSugestoes}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.itemSugestao}
          onPress={() => {
            setIgrejaSelecionada(item);
            setBuscaIgreja(item.nome);
            setIgrejas([]);
          }}
        >
          <Text style={styles.itemSugestaoTexto}>{item.nome}</Text>
        </TouchableOpacity>
      )}
    />
  )}
</View>




      <Text style={styles.label}>MINISTÉRIO</Text>
      <TextInput
        style={styles.input}
        placeholder="Digite ou pesquise ministério"
        placeholderTextColor={cores.InputPlaceholder}
        value={buscaMinisterio}
        onChangeText={(text) => {
          setBuscaMinisterio(text);
          setMinisterioSelecionado(null); // limpa seleção ao digitar
        }}
      />
      {ministerios.length > 0 && (
        <FlatList
          data={ministerios}
          keyExtractor={(item, index) => index.toString()}
          style={styles.listaSugestoes}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.itemSugestao}
              onPress={() => {
                setMinisterioSelecionado(item);
                setBuscaMinisterio(item.ministerio);
                setMinisterios([]);
              }}
            >
              <Text style={styles.itemSugestaoTexto}>{item.ministerio}</Text>
            </TouchableOpacity>
          )}
        />
      )}

    <TouchableOpacity
      style={[styles.botao, carregando && { opacity: 0.6 }]}
      disabled={carregando}
      onPress={handleEnviar}
    >
      <Text style={styles.botaoTexto}>
        {carregando ? "ENVIANDO..." : "ENVIAR"}
      </Text>
    </TouchableOpacity>
      </View>
      </ScrollView>
      </KeyboardAvoidingView>


      <ModalFeedback
        visible={modalSucesso}
        tipo="sucesso"
        mensagem="Conta criada com sucesso!"
      />
      <ModalFeedback visible={modalErro} mensagem={erroMensagem} />
    </SafeAreaView>
  );
}

function estilosCriarConta(cores) {
  return {
  voltarBotao: {
    position: "absolute",
    top: 2,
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
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  formulario: {
    width: "100%",
    maxWidth: 500,
    alignSelf: "center",
    backgroundColor: cores.FundoCard,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: cores.ListasBordas,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  logo: {
    width: 64,
    height: 64,
    alignSelf: "center",
    marginBottom: 12,
    borderRadius: 32,
  },
  titulo: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 22,
    color: cores.Titulo,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
    marginBottom: 6,
    color: cores.TextoSecundario,
  },
  input: {
    borderWidth: 1,
    borderColor: cores.InputBorda,
    backgroundColor: cores.FundoInput,
    paddingHorizontal: 14,
    minHeight: 50,
    marginBottom: 13,
    fontSize: 16,
    borderRadius: 13,
    color: cores.InputTexto,
  },
  listaSugestoes: {
    maxHeight: 140,
    backgroundColor: cores.FundoCard,
    borderWidth: 1,
    borderColor: cores.InputBorda,
    marginBottom: 12,
    borderRadius: 13,
  },
  itemSugestao: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: cores.ListasBordas,
  },
  itemSugestaoTexto: {
    color: cores.Texto,
  },
  senhaContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: cores.InputBorda,
    backgroundColor: cores.FundoInput,
    borderRadius: 13,
    paddingRight: 10,
    marginBottom: 15,
  },
  senhaInput: {
    flex: 1,
    padding: 10,
    fontSize: 16,
    color: cores.InputTexto,
  },
  olhoBotao: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  botao: {
    backgroundColor: cores.BotaoPadrao,
    minHeight: 52,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  botaoTexto: {
    color: cores.BotaoTexto,
    fontWeight: "bold",
    fontSize: 16,
  },
  };
}
