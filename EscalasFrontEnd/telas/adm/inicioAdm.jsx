import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import AdmInferior from "../barras/adminferior";
import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useRealtimeEvents } from "../utils/realtime";
import { useCores, useEstilos, useTema } from "../estilos/cores";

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
  function onChangeCalendario(event, selectedDate) {
    if (event.type === "dismissed") {
      setMostrarCalendario(false);
      return;
    }

    const currentDate = selectedDate || dataSelecionada;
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

  if (!user || !user.id) return <View style={styles.container}><Text style={{ marginTop: 50, textAlign: "center", color: cores.Texto }}>Usuário não encontrado. Por favor, faça login novamente.</Text></View>;
  if (escalas === null) return <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}><ActivityIndicator size="large" color={cores.IconesTema} /></View>;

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


  return (
    <View style={styles.container}>
      {/* TOPO */}
      <View style={styles.topo}>
        <Image source={require("../../img/Logo Circular.png")} style={styles.logo}/>
        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={16} color={cores.Icones} style={styles.searchIcon}/>
          <TextInput placeholder="Pesquisar ministério ou nome" placeholderTextColor={cores.Icones} style={styles.input} value={search} onChangeText={setSearch}/>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* PRÓXIMA ESCALA */}
      <View style={styles.cardContainer}>
        <Text style={styles.escalaTexto}>Próxima escala</Text>
        <View style={styles.card}>
          <View style={styles.cardItem}>
            <MaterialIcons name="calendar-today" size={24} color={cores.IconesPadrao}/>
            <View style={styles.cardItemText}>
              <Text style={styles.cardTitle}>Dia da Semana</Text>
              <Text style={styles.cardDate}>
                {proxima ? proxima.data.toLocaleDateString("pt-BR", { weekday: "long" }).charAt(0).toUpperCase() + proxima.data.toLocaleDateString("pt-BR", { weekday: "long" }).slice(1) : "-"}
              </Text>
            </View>
          </View>

          <View style={styles.cardItem}>
            <MaterialIcons name="calendar-month" size={24} color={cores.IconesPadrao}/>
            <View style={styles.cardItemText}>
              <Text style={styles.cardTitle}>Data</Text>
              <Text style={styles.cardDate}>
                {proxima ? proxima.data.toLocaleDateString("pt-BR") : "-"}
              </Text>
            </View>
          </View>

          <View style={styles.cardItem}>
            <MaterialIcons name="church" size={24} color={cores.IconesPadrao}/>
            <View style={styles.cardItemText}>
              <Text style={styles.cardTitle}>Ministério</Text>
              <Text style={styles.cardDate}>{proxima ? proxima.ministerio : "-"}</Text>
            </View>
          </View>
        </View>
      </View>
        {/* MINHA ESCALA MENSAL */}
        <View style={styles.sectionHeader}>
          <Text style={styles.escalaTexto}>Minha Escala Mensal:</Text>
        </View>
        <View style={[styles.tabela, { maxHeight: 200 }]}>
          <View style={styles.tabelaLinhaHeader}>
            <Text style={styles.tabelaHeaderTexto}>DIA DA SEMANA</Text>
            <Text style={styles.tabelaHeaderTexto}>DATA</Text>
            <Text style={styles.tabelaHeaderTexto}>MÊS</Text>
            <Text style={styles.tabelaHeaderTexto}>MINISTÉRIO</Text>
          </View>
          {escalasFiltradas.length === 0 && (
            <Text style={{ padding: 14, textAlign: "center", color: cores.TextoSecundario }}>
              Nenhuma escala sua encontrada neste mês.
            </Text>
          )}
            {escalasFiltradas.map((item, index) => {
            const dataObj = item.data;
            const mes = dataObj.toLocaleDateString("pt-BR", { month: "long" });
            const dia = dataObj.getDate();
            const diaSemana = dataObj.toLocaleDateString("pt-BR", { weekday: "long" }); // obtém o dia da semana
            return (
              <View key={index} style={styles.tabelaLinha}>
                <Text style={styles.tabelaTexto}>{diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1)}</Text>
                <Text style={styles.tabelaTexto}>{dia}</Text>
                <Text style={styles.tabelaTexto}>{mes.charAt(0).toUpperCase() + mes.slice(1)}</Text>
                <Text style={styles.tabelaTexto}>{item.ministerio}</Text>
              </View>
            );
          })}
        </View>

        {/* ESCALA GERAL DO MÊS + BOTÃO */}
        <View style={styles.sectionHeader}>
          <Text style={styles.escalaTexto}>Escala Geral do Mês:</Text>
          <TouchableOpacity style={styles.addButton} onPress={() => setMostrarCalendario(true)}>
            <MaterialIcons name="add" size={19} color={cores.BotaoTexto} />
            <Text style={styles.addButtonText}>Adicionar</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.tabela}>
          <View style={styles.tabelaLinhaHeader}>
            <Text style={styles.tabelaHeaderTexto}>DIA DA SEMANA</Text>
            <Text style={styles.tabelaHeaderTexto}>DATA</Text>
            <Text style={styles.tabelaHeaderTexto}>MÊS</Text>
            <Text style={styles.tabelaHeaderTexto}>NOME</Text>
          </View>
          {escalasGeralFiltradas.length === 0 && (
            <Text style={{ padding: 8, textAlign: "center", color: cores.TextoSecundario }}>Nenhuma escala encontrada.</Text>
          )}
          {escalasGeralFiltradas.map((item, index) => {
            const dataObj = item.data;
            const mes = dataObj.toLocaleDateString("pt-BR", { month: "long" });
            const dia = dataObj.getDate();
            const diaSemana = dataObj.toLocaleDateString("pt-BR", { weekday: "long" });
            return (
              <TouchableOpacity
                key={index}
                style={styles.tabelaLinha}
                onPress={() => {
                  setEscalaSelecionada(item);
                  setEditarData(item.data.toLocaleDateString("pt-BR"));
                  setEditarMinisterio(item.ministerio);
                  setUsuarioSelecionado(usuarios.find(u => String(u.id) === String(item.pessoa_id)));
                  setBuscaUsuario(item.pessoa_nome);
                  setModalEditarVisible(true);
                }}
              >
                <Text style={styles.tabelaTexto}>{diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1)}</Text>
                <Text style={styles.tabelaTexto}>{dia}</Text>
                <Text style={styles.tabelaTexto}>{mes.charAt(0).toUpperCase() + mes.slice(1)}</Text>
                <Text style={styles.tabelaTexto}>{item.pessoa_nome}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {/* ESCALA GERAL DO PRÓXIMO MÊS */}
        {escalasGeralProximoMes.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.escalaTexto}>Escala Geral do Próximo Mês:</Text>
            </View>
            <View style={styles.tabela}>
              <View style={styles.tabelaLinhaHeader}>
                <Text style={styles.tabelaHeaderTexto}>DIA DA SEMANA</Text>
                <Text style={styles.tabelaHeaderTexto}>DATA</Text>
                <Text style={styles.tabelaHeaderTexto}>MÊS</Text>
                <Text style={styles.tabelaHeaderTexto}>NOME</Text>
              </View>
              {escalasGeralProximoMes.map((item, index) => {
                const dataObj = item.data;
                const mes = dataObj.toLocaleDateString("pt-BR", { month: "long" });
                const dia = dataObj.getDate();
                const diaSemana = dataObj.toLocaleDateString("pt-BR", { weekday: "long" });
                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.tabelaLinha}
                    onPress={() => {
                      setEscalaSelecionada(item);
                      setEditarData(item.data.toLocaleDateString("pt-BR"));
                      setEditarMinisterio(item.ministerio);
                      setUsuarioSelecionado(usuarios.find(u => String(u.id) === String(item.pessoa_id)));
                      setBuscaUsuario(item.pessoa_nome);
                      setModalEditarVisible(true);
                    }}
                  >
                    <Text style={styles.tabelaTexto}>{diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1)}</Text>
                    <Text style={styles.tabelaTexto}>{dia}</Text>
                    <Text style={styles.tabelaTexto}>{mes.charAt(0).toUpperCase() + mes.slice(1)}</Text>
                    <Text style={styles.tabelaTexto}>{item.pessoa_nome}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {/* MODAL CRIAR */}
      {modalCriarVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={{ fontSize: 16, fontWeight: "bold", marginBottom: 10, color: cores.Titulo }}>Adicionar Escala</Text>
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
                style={[styles.modalButton, { backgroundColor: "#999" }]} // Antes era "#d00"
                onPress={() => setModalCriarVisible(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: cores.Barras }]} // Antes era "#007aff"
                onPress={adicionarEscala}
              >
                <Text style={styles.modalButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* MODAL EDITAR/APAGAR */}
      {modalEditarVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={{ fontSize:16, fontWeight:"bold", marginBottom:10, color: cores.Titulo }}>Editar/Apagar Escala</Text>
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
                style={[styles.modalButton, { backgroundColor: "#a32e2e" }]}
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
          </View>
        </View>
      )}

    {mostrarCalendario && (
        <DateTimePicker
              value={dataSelecionada}
              mode="date"
              display="calendar"
              themeVariant={escuro ? "dark" : "light"}
              minimumDate={new Date()}
              onChange={onChangeCalendario}
            />
      )}


      <AdmInferior navigation={navigation} route={{ params: { user } }} />
    </View>
  );
}

function estilosInicioAdm(cores) {
  return {
  container: {
    flex: 1,
    backgroundColor: cores.FundoDeTela
  },
  topo: {
    backgroundColor: cores.Barras,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    height: 92,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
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
    borderRadius: 15,
    paddingHorizontal: 10,
    flex: 1,
    marginHorizontal: 10,
    height: 42,
    borderWidth: 1,
    borderColor: cores.ListasBordas,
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
    paddingHorizontal: 16,
    marginTop: 17,
  },
  card: {
    backgroundColor: cores.Barras,
    borderRadius: 18,
    paddingVertical: 17,
    paddingHorizontal: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  cardItem: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1, // divide bem o espaço entre os itens
    paddingHorizontal: 3,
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
    fontSize: 13,
    fontWeight: "700",
    marginTop: 2,
    textAlign: "center",
  },
  escalaTexto: {
    fontSize: 16,
    fontWeight: "700",
    color: cores.Texto,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 22,
    marginBottom: 1,
  },
  addButton: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 12,
    paddingHorizontal: 11,
    backgroundColor: cores.BotaoPadrao,
  },
  addButtonText: {
    color: cores.BotaoTexto,
    fontSize: 11,
    fontWeight: "700",
  },
  tabela: {
    marginTop: 9,
    marginHorizontal: 14,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: cores.FundoTabela,
    borderWidth: 1,
    borderColor: cores.ListasBordas,
  },
  tabelaLinhaHeader: {
    flexDirection: "row",
    backgroundColor: cores.BotaoPadrao,
    paddingVertical: 11,
    paddingHorizontal: 5,
  },
  tabelaLinha: {
    flexDirection: "row",
    backgroundColor: cores.FundoTabela,
    paddingVertical: 11,
    paddingHorizontal: 5,
    borderBottomWidth: 1,
    borderBottomColor: cores.ListasBordas,
  },
  tabelaHeaderTexto: {
    flex: 1,
    fontWeight: "bold",
    color: cores.IconesPadrao,
    textAlign: "center",
    fontSize: 10,
    letterSpacing: 0.15,
  },
  tabelaTexto: {
    flex: 1,
    textAlign: "center",
    fontSize: 12,
    paddingHorizontal: 2,
    color: cores.Titulo,
  },
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: cores.ModalFundo,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: cores.ModalContainer,
    padding: 20,
    borderRadius: 18,
    width: "100%",
    borderWidth: 1,
    borderColor: cores.ListasBordas,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: cores.InputBorda,
    borderRadius: 11,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginBottom: 10,
    backgroundColor: cores.FundoInput,
    color: cores.InputTexto,
  },
  modalButton: {
  flex: 1,
  paddingVertical: 10,
  borderRadius: 11,
  marginHorizontal: 5,
  alignItems: "center",
  },
  modalButtonText: {
    color: cores.BotaoTexto,
    fontWeight: "bold",
  },

  };
}
