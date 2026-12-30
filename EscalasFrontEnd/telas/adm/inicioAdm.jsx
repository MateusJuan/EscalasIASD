import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CartaoProximaEscala from "../componentes/CartaoProximaEscala";
import TabelaEscalas from "../componentes/TabelaEscalas";
import AdmInferior from "../barras/adminferior";
import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos, useTema } from "../estilos/cores";
import { SafeAreaView } from "react-native-safe-area-context";

function normalizarTexto(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

export default function InicioAdm({ navigation, route }) {
  const cores = useCores();
  const { escuro } = useTema();
  const styles = useEstilos(estilosInicioAdm);
  const [user, setUser] = useState(route.params?.user || null);
  const [escalas, setEscalas] = useState(null);
  const [search, setSearch] = useState("");
  const [versaoTempoReal, setVersaoTempoReal] = useState(0);
  useRealtimeEvents({
    onEscalasAlteradas: () => setVersaoTempoReal((valor) => valor + 1),
  });

  // Modal Criar
  const [modalCriarVisible, setModalCriarVisible] = useState(false);
  const [novaData, setNovaData] = useState("");
  const [novoMinisterio, setNovoMinisterio] = useState("");
  const [buscaMinisterio, setBuscaMinisterio] = useState("");

  // Modal Editar/Apagar
  const [modalEditarVisible, setModalEditarVisible] = useState(false);
  const [escalaSelecionada, setEscalaSelecionada] = useState(null);
  const [editarData, setEditarData] = useState("");
  const [editarMinisterio, setEditarMinisterio] = useState("");

  // Busca por nome
  const [usuarios, setUsuarios] = useState([]);
  const [usuarioSelecionado, setUsuarioSelecionado] = useState(null);
  const [buscaUsuario, setBuscaUsuario] = useState("");

  // Lista de ministérios do backend
  const [ministerios, setMinisterios] = useState([]);
  const [ministerioSelecionado, setMinisterioSelecionado] = useState(null);

  // Calendário (DateTimePicker)
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [dataSelecionada, setDataSelecionada] = useState(new Date());


  function parseDataBR(dataStr) {
    if (!dataStr) return null;
    let data;
    if (dataStr.includes("/")) {
      const [dia, mes, ano] = dataStr.split("/").map(Number);
      data = new Date(ano, mes - 1, dia);
      if (data.getDate() !== dia || data.getMonth() !== mes - 1 || data.getFullYear() !== ano) return null;
    } else if (dataStr.includes("-")) {
      const [ano, mes, dia] = dataStr.split("-").map(Number);
      data = new Date(ano, mes - 1, dia);
      if (data.getDate() !== dia || data.getMonth() !== mes - 1 || data.getFullYear() !== ano) return null;
    } else return null;
    return data;
  }
  function onValueCalendario(_event, selectedDate) {
    if (!selectedDate) return;
    const currentDate = selectedDate;
    setMostrarCalendario(false);
    setDataSelecionada(currentDate);

    // Formata para dd/mm/aaaa
    const dia = String(currentDate.getDate()).padStart(2, "0");
    const mes = String(currentDate.getMonth() + 1).padStart(2, "0");
    const ano = currentDate.getFullYear();

    const dataFormatada = `${dia}/${mes}/${ano}`;

    setNovaData(dataFormatada); // <-- já preenche o input
    setModalCriarVisible(true); // <-- abre o modal que você já tem
  }

  // === Carregar usuário logado ===
  useEffect(() => {
    async function loadUser() {
      if (!user) {
        try {
          const jsonValue = await AsyncStorage.getItem("usuarioLogado");
          if (jsonValue != null) setUser(JSON.parse(jsonValue));
          else {
            Alert.alert("Usuário não encontrado", "Faça login novamente.");
            navigation.navigate("Login");
          }
        } catch (e) {
          Alert.alert("Erro", "Falha ao carregar usuário.");
          navigation.navigate("Login");
        }
      }
    }
    loadUser();
  }, []);

  // === Carregar escalas ===
  useEffect(() => {
    async function carregarEscalas() {
      try {
        const res = await fetch("https://agendas-escalas-iasd-backend.onrender.com/api/escalas");
        const data = await res.json();
        const escalasComData = data.map((e) => ({ ...e, data: parseDataBR(e.data) })).filter((e) => e.data !== null);
        setEscalas(escalasComData);
      } catch (error) {
        Alert.alert("Erro", "Não foi possível carregar as escalas.");
        setEscalas([]);
      }
    }
    carregarEscalas();
  }, [modalCriarVisible, modalEditarVisible, versaoTempoReal]);

  // === Carregar usuários ===
  useEffect(() => {
    async function carregarUsuarios() {
      try {
        const res = await fetch("https://agendas-escalas-iasd-backend.onrender.com/api/usuarios");
        const data = await res.json();
        setUsuarios(data);
      } catch (e) {
        Alert.alert("Erro", "Não foi possível carregar os usuários.");
      }
    }
    carregarUsuarios();
  }, []);

  // === Carregar ministérios enquanto digita ===
  useEffect(() => {
    async function carregarMinisterios() {
      if (user?.tipo !== "developer" || !buscaMinisterio) {
        setMinisterios([]);
        return;
      }
      try {
        const res = await fetch(`https://agendas-escalas-iasd-backend.onrender.com/api/ministerios?search=${buscaMinisterio}`);
        if (!res.ok) return;
        const data = await res.json();
        setMinisterios(data);
      } catch (e) {
        console.error("Erro ao buscar ministérios:", e);
      }
    }
    carregarMinisterios();
  }, [buscaMinisterio, user?.tipo]);

  // === Funções para criar escala ===
  async function adicionarEscala() {
    const ehDeveloper = user?.tipo === "developer";
    const ministerioFinal = ehDeveloper
      ? (ministerioSelecionado?.ministerio || novoMinisterio).trim()
      : String(user?.ministerio || "").trim();

    if (!novaData || !usuarioSelecionado || !ministerioFinal) {
      Alert.alert("Não foi possível criar a escala", "Confira a data, o usuário e o ministério definido no seu perfil.");
      return;
    }

    const dataFormatada = novaData.includes("/") ? novaData.split("/").reverse().join("-") : novaData;

    try {
      const token = await AsyncStorage.getItem("token");
      const res = await fetch("https://agendas-escalas-iasd-backend.onrender.com/api/escalas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({
          data: dataFormatada,
          ministerio: ministerioFinal,
          id_ministerio: ministerioSelecionado ? ministerioSelecionado.id : null,
          pessoa_id: usuarioSelecionado.id,
          igreja: user.igreja
        }),
      });

      if (res.ok) {
        // Fecha o modal e limpa os campos
        setModalCriarVisible(false);
        setNovaData("");
        setNovoMinisterio("");
        setBuscaUsuario("");
        setBuscaMinisterio("");
        setUsuarioSelecionado(null);
        setMinisterioSelecionado(null);
      } else {
        const result = await res.json().catch(() => ({}));
        Alert.alert("Erro", result.error || "Falha ao adicionar escala.");
      }

    } catch (e) {
      Alert.alert("Erro", "Erro ao conectar com o servidor.");
    }
  }

  // === Funções para editar/apagar escala ===
  async function atualizarEscala() {
    if (!escalaSelecionada || !usuarioSelecionado) {
      Alert.alert("Erro", "Selecione um usuário para a escala.");
      return;
    }

    let dataFormatada = editarData.includes("/") ? editarData.split("/").reverse().join("-") : editarData;

    try {
      const res = await fetch(`https://agendas-escalas-iasd-backend.onrender.com/api/escalas/${escalaSelecionada.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: dataFormatada,
          ministerio: editarMinisterio,
          pessoa_id: usuarioSelecionado.id // <-- isso garante que o backend receba o usuário
        }),
      });

      const result = await res.json();

      if (res.ok) {
        // Atualiza a lista local e fecha o modal
        Alert.alert("Sucesso", "Escala atualizada!");
        setModalEditarVisible(false);
        setEscalaSelecionada(null);
        setEditarData("");
        setEditarMinisterio("");
        setUsuarioSelecionado(null);
        setBuscaUsuario("");
      } else {
        Alert.alert("Erro", result.error || "Falha ao atualizar escala.");
      }
    } catch (e) {
      Alert.alert("Erro", "Erro ao conectar com o servidor.");
    }
  }

  async function deletarEscala() {
    if (!escalaSelecionada) return;
    try {
      const res = await fetch(`https://agendas-escalas-iasd-backend.onrender.com/api/escalas/${escalaSelecionada.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        Alert.alert("Sucesso", "Escala apagada!");
        setModalEditarVisible(false);
        setEscalaSelecionada(null);
        setEditarData("");
        setEditarMinisterio("");
      } else Alert.alert("Erro", "Falha ao apagar escala.");
    } catch (e) {
      Alert.alert("Erro", "Erro ao conectar com o servidor.");
    }
  }

  if (!user || !user.id) return <SafeAreaView style={styles.container} edges={["top"]}><Text style={{ marginTop: 50, textAlign: "center", color: cores.Texto }}>Usuário não encontrado. Por favor, faça login novamente.</Text></SafeAreaView>;
  if (escalas === null) return <SafeAreaView style={[styles.container, { justifyContent: "center", alignItems: "center" }]} edges={["top"]}><ActivityIndicator size="large" color={cores.IconesTema} /></SafeAreaView>;

  // === Processamento das escalas do usuário e do mês ===
  const hoje = new Date();
  const mesAtual = hoje.getMonth();
  const anoAtual = hoje.getFullYear();

  // Escalas do mês atual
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

  // Escalas gerais do mês atual (apenas da mesma igreja do usuário)
  const escalasGeralMes = escalas.filter(
    (e) =>
      e.data.getMonth() === mesAtual &&
      e.data.getFullYear() === anoAtual &&
      e.igreja === user.igreja
  );


  // Escalas do próximo mês
  const proximoMes = (mesAtual + 1) % 12;
  const anoProximoMes = mesAtual === 11 ? anoAtual + 1 : anoAtual;

  // Escalas do próximo mês (apenas da mesma igreja do usuário)
  const escalasGeralProximoMes = escalas.filter(
    (e) =>
      e.data.getMonth() === proximoMes &&
      e.data.getFullYear() === anoProximoMes &&
      e.igreja === user.igreja
  );


  const escalasGeralProximoMesFiltradas = escalasGeralProximoMes.filter(
    e => String(e.pessoa_nome || "").toLowerCase().includes(search.toLowerCase())
  );
  escalasGeralProximoMes.sort((a, b) => a.data - b.data);


    const escalasFiltradas = escalasUsuarioMes.filter(e => String(e.ministerio || "").toLowerCase().includes(search.toLowerCase()));
    const escalasGeralFiltradas = escalasGeralMes.filter(e => String(e.pessoa_nome || "").toLowerCase().includes(search.toLowerCase()));
    escalasGeralFiltradas.sort((a, b) => a.data - b.data);
    escalasGeralFiltradas.sort((a,b)=>a.data.getDate()-b.data.getDate());

    // Função de máscara de data
    function formatarData(text) {
      let data = text.replace(/\D/g, ""); // remove tudo que não for número
      if (data.length > 2 && data.length <= 4) {
        data = data.replace(/(\d{2})(\d+)/, "$1/$2");
      } else if (data.length > 4) {
        data = data.replace(/(\d{2})(\d{2})(\d{0,4})/, "$1/$2/$3");
      }
      return data;
    }

  function abrirEdicaoEscala(item) {
    setEscalaSelecionada(item);
    setEditarData(item.data.toLocaleDateString("pt-BR"));
    setEditarMinisterio(item.ministerio);
    setUsuarioSelecionado(usuarios.find((usuario) => String(usuario.id) === String(item.pessoa_id)));
    setBuscaUsuario(item.pessoa_nome);
    setModalEditarVisible(true);
  }


  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* TOPO */}
      <View style={styles.topo}>
        <Image source={require("../../img/Logo Circular.png")} style={styles.logo}/>
        <View style={styles.searchContainer}>
          <MaterialCommunityIcons name="magnify" size={19} color={cores.Icones} style={styles.searchIcon}/>
          <TextInput placeholder="Pesquisar ministério ou nome" placeholderTextColor={cores.Icones} style={styles.input} value={search} onChangeText={setSearch}/>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.dashboardContent} showsVerticalScrollIndicator={false}>
      <View style={styles.cardContainer}>
        <CartaoProximaEscala escala={proxima} />
      </View>
      <View style={styles.dashboardSection}>
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Minha escala deste mês</Text>
            <Text style={styles.sectionCaption}>Suas próximas designações</Text>
          </View>
        </View>
        <TabelaEscalas
          escalas={escalasFiltradas}
          mostrarPessoa={false}
          mensagemVazia="Nenhuma escala sua encontrada neste mês."
        />
      </View>

      <View style={styles.dashboardSection}>
        <View style={styles.sectionHeading}>
          <View style={styles.sectionHeadingText}>
            <Text style={styles.sectionTitle}>Escala geral do mês</Text>
            <Text style={styles.sectionCaption}>Programação da igreja</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setMostrarCalendario(true)}
            accessibilityRole="button"
            accessibilityLabel="Adicionar escala"
          >
            <MaterialCommunityIcons name="plus-circle-outline" size={24} color={cores.IconesTema} />
          </TouchableOpacity>
        </View>
        <TabelaEscalas
          escalas={escalasGeralFiltradas}
          mensagemVazia="Nenhuma escala encontrada."
          onPressEscala={abrirEdicaoEscala}
        />
      </View>

      {escalasGeralProximoMes.length > 0 && (
        <View style={styles.dashboardSection}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionTitle}>Escala geral do próximo mês</Text>
              <Text style={styles.sectionCaption}>Programação da igreja</Text>
            </View>
          </View>
          <TabelaEscalas
            escalas={escalasGeralProximoMesFiltradas}
            mensagemVazia="Nenhuma escala encontrada."
            onPressEscala={abrirEdicaoEscala}
          />
        </View>
      )}
      </ScrollView>

      {/* MODAL CRIAR */}
      {modalCriarVisible && (
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView style={styles.modalKeyboard} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.modalContent}>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.modalTitle}>Adicionar escala</Text>
            <Text style={styles.modalSubtitle}>Informe a data e escolha a pessoa escalada.</Text>
            <Text style={{ color: cores.Texto }}>Data (dd/mm/aaaa):</Text>
            <TextInput
              value={novaData}
              onChangeText={(text) => setNovaData(formatarData(text))}
              placeholder="Ex: 02/10/2025"
              placeholderTextColor={cores.InputPlaceholder}
              keyboardType="numeric"
              maxLength={10}
              style={styles.modalInput}
            />
            <Text style={{ color: cores.Texto }}>Nome do Usuário:</Text>
            <TextInput value={buscaUsuario} onChangeText={(text)=>{setBuscaUsuario(text); setUsuarioSelecionado(null);}} placeholder="Digite o nome" placeholderTextColor={cores.InputPlaceholder} style={styles.modalInput}/>
            {buscaUsuario.length>0 && !usuarioSelecionado && (
              <ScrollView style={{ maxHeight: 100, marginBottom:10, borderWidth:1, borderColor: cores.InputBorda, borderRadius:5, backgroundColor: cores.FundoInput }}>
                {usuarios.filter(u =>
                  normalizarTexto(u.nome).includes(normalizarTexto(buscaUsuario)) &&
                  (user?.tipo === "developer" || normalizarTexto(u.ministerio) === normalizarTexto(user?.ministerio)) &&
                  (user?.tipo === "developer" || !user?.igreja_id || !u.igreja_id || String(user.igreja_id) === String(u.igreja_id))
                ).map(u=>(
                  <TouchableOpacity key={u.id} onPress={()=>{setUsuarioSelecionado(u); setBuscaUsuario(u.nome);}} style={{ paddingVertical:8, paddingHorizontal:10, borderBottomWidth:1, borderBottomColor: cores.ListasBordas }}>
                    <Text style={{ color: cores.Texto }}>{u.nome}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            {user?.tipo === "developer" ? (
              <>
                <Text style={{ color: cores.Texto }}>Ministério:</Text>
                <TextInput value={buscaMinisterio} onChangeText={(text)=>{setBuscaMinisterio(text); setMinisterioSelecionado(null); setNovoMinisterio(text);}} placeholder="Digite ou selecione" placeholderTextColor={cores.InputPlaceholder} style={styles.modalInput}/>
                {buscaMinisterio.length>0 && !ministerioSelecionado && (
                  <ScrollView style={{ maxHeight:100, marginBottom:10, borderWidth:1, borderColor: cores.InputBorda, borderRadius:5, backgroundColor: cores.FundoInput }}>
                    {ministerios.map(m=>(
                      <TouchableOpacity key={m.id} onPress={()=>{setMinisterioSelecionado(m); setBuscaMinisterio(m.ministerio); setNovoMinisterio(m.ministerio);}} style={{ paddingVertical:8, paddingHorizontal:10, borderBottomWidth:1, borderBottomColor: cores.ListasBordas }}>
                        <Text style={{ color: cores.Texto }}>{m.ministerio}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </>
            ) : (
              <View style={{ marginTop: 4, marginBottom: 12, padding: 12, borderWidth: 1, borderColor: cores.InputBorda, borderRadius: 10, backgroundColor: cores.FundoInput }}>
                <Text style={{ color: cores.TextoSecundario, fontSize: 12 }}>MINISTÉRIO DO SEU PERFIL</Text>
                <Text style={{ color: cores.Titulo, fontWeight: "700", marginTop: 3 }}>{user?.ministerio || "Ministério não informado"}</Text>
              </View>
            )}
            <View style={{ flexDirection:"row", justifyContent:"space-between", marginTop:15 }}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setModalCriarVisible(false)}
              >
                <Text style={styles.modalButtonTextSecondary}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: cores.Barras }]} // Antes era "#007aff"
                onPress={adicionarEscala}
              >
                <Text style={styles.modalButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
            </ScrollView>
          </View>
          </KeyboardAvoidingView>
        </View>
      )}

      {/* MODAL EDITAR/APAGAR */}
      {modalEditarVisible && (
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView style={styles.modalKeyboard} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.modalContent}>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.modalTitle}>Editar escala</Text>
            <Text style={styles.modalSubtitle}>Revise os dados antes de salvar ou apagar.</Text>
            <Text style={{ color: cores.Texto }}>Data (dd/mm/aaaa):</Text>
            <TextInput
              value={editarData}
              onChangeText={(text) => setEditarData(formatarData(text))}
              placeholder="Ex: 02/10/2025"
              placeholderTextColor={cores.InputPlaceholder}
              keyboardType="numeric"
              maxLength={10}
              style={styles.modalInput}
            />
            <Text style={{ color: cores.Texto }}>Usuário:</Text>
            <TextInput
              value={buscaUsuario}
              onChangeText={(text) => { setBuscaUsuario(text); setUsuarioSelecionado(null); }}
              placeholder="Digite o nome"
              style={styles.modalInput}
            />
            {buscaUsuario.length > 0 && !usuarioSelecionado && (
              <ScrollView style={{ maxHeight: 100, marginBottom:10, borderWidth:1, borderColor: cores.InputBorda, borderRadius:5, backgroundColor: cores.FundoInput }}>
                {usuarios
                  .filter(u => u.nome.toLowerCase().includes(buscaUsuario.toLowerCase()))
                  .map(u => (
                    <TouchableOpacity
                      key={u.id}
                      onPress={() => { setUsuarioSelecionado(u); setBuscaUsuario(u.nome); }}
                      style={{ paddingVertical:8, paddingHorizontal:10, borderBottomWidth:1, borderBottomColor: cores.ListasBordas }}
                    >
                      <Text style={{ color: cores.Texto }}>{u.nome}</Text>
                    </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            <Text style={{ color: cores.Texto }}>Ministério:</Text>
            <TextInput value={editarMinisterio} onChangeText={setEditarMinisterio} placeholder="Ex: Ministério X" style={styles.modalInput}/>
            <View style={{ flexDirection:"row", justifyContent:"space-between", marginTop:15 }}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: cores.ModalErro }]}
                onPress={deletarEscala}
              >
                <Text style={styles.modalButtonText}>Apagar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: cores.Barras }]}
                onPress={atualizarEscala}
              >
                <Text style={styles.modalButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={{ marginTop: 10, alignSelf:"center" }}
              onPress={()=>setModalEditarVisible(false)}
            >
              <Text style={{ color: cores.TextoSecundario }}>Cancelar</Text>
            </TouchableOpacity>
            </ScrollView>
          </View>
          </KeyboardAvoidingView>
        </View>
      )}

    {mostrarCalendario && (
        <DateTimePicker
              value={dataSelecionada}
              mode="date"
              display="calendar"
              themeVariant={escuro ? "dark" : "light"}
              minimumDate={new Date()}
              onValueChange={onValueCalendario}
              onDismiss={() => setMostrarCalendario(false)}
            />
      )}


      <AdmInferior navigation={navigation} route={{ params: { user } }} />
    </SafeAreaView>
  );
}

function estilosInicioAdm(cores) {
  return {
  container: {
    flex: 1,
    backgroundColor: cores.FundoDeTela,
  },
  dashboardContent: {
    paddingBottom: 16,
  },
  topo: {
    backgroundColor: cores.Barras,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    minHeight: 88,
    paddingVertical: 12,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  logo: {
    width: 50,
    height: 50,
    resizeMode: "contain"
  },
  searchContainer: {
    flexDirection: "row",
    backgroundColor: cores.FundoCard,
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 10,
    flex: 1,
    marginHorizontal: 10,
    height: 35,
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
    paddingHorizontal: 20,
    marginTop: 20,
  },
  dashboardSection: {
    marginHorizontal: 16,
    marginTop: 20,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionHeadingText: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    color: cores.Titulo,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "800",
  },
  sectionCaption: {
    color: cores.TextoSecundario,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  addButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
  },
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    elevation: 20,
    backgroundColor: cores.ModalFundo,
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
  },
  modalContent: {
    backgroundColor: cores.ModalContainer,
    padding: 22,
    borderRadius: 22,
    width: "100%",
    maxWidth: 520,
    maxHeight: "100%",
    borderWidth: 1,
    borderColor: cores.ListasBordas,
  },
  modalKeyboard: {
    width: "100%",
    maxHeight: "92%",
    justifyContent: "center",
  },
  modalScroll: {
    paddingBottom: 2,
  },
  modalTitle: {
    color: cores.Titulo,
    fontSize: 21,
    fontWeight: "700",
  },
  modalSubtitle: {
    color: cores.TextoSecundario,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: cores.InputBorda,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 48,
    marginBottom: 12,
    backgroundColor: cores.FundoInput,
    color: cores.InputTexto,
  },
  modalButton: {
  flex: 1,
  minHeight: 48,
  paddingVertical: 12,
  borderRadius: 12,
  marginHorizontal: 5,
  alignItems: "center",
  justifyContent: "center",
  },
  modalButtonText: {
    color: cores.BotaoTexto,
    fontWeight: "bold",
  },
  modalButtonSecondary: {
    backgroundColor: cores.FundoInput,
    borderWidth: 1,
    borderColor: cores.InputBorda,
  },
  modalButtonTextSecondary: {
    color: cores.Titulo,
    fontWeight: "bold",
  },

  };
}
