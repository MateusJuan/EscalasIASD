import { Image, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useCores, useEstilos } from "../estilos/cores";

export default function PainelPerfil({ nome, avatar, email, dataNascimento, igreja, ministerio }) {
  const cores = useCores();
  const styles = useEstilos(estilosPainel);
  const informacoes = [
    { chave: "email", rotulo: "Email", valor: email || "Email não informado", icone: "email-outline" },
    { chave: "nascimento", rotulo: "Data de nascimento", valor: dataNascimento || "Não informado", icone: "cake-variant" },
    { chave: "igreja", rotulo: "Igreja", valor: igreja || "Igreja não informada", icone: "church" },
    { chave: "ministerio", rotulo: "Ministério", valor: ministerio || "Ministério não informado", icone: "account-group-outline" },
  ];

  return (
    <>
      <View style={styles.hero}>
        <View style={styles.avatarRing}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarLetter}>{nome ? nome.charAt(0).toLocaleUpperCase("pt-BR") : "U"}</Text>
            </View>
          )}
        </View>
        <Text style={styles.eyebrow}>PERFIL DA CONTA</Text>
        <Text style={styles.nome}>{nome || "Nome não informado"}</Text>
        <Text style={styles.apoio}>Seus dados e preferências do aplicativo</Text>
      </View>

      <View style={styles.cardInformacoes}>
        <View style={styles.tituloSecao}>
          <MaterialCommunityIcons name="account-details-outline" size={20} color={cores.IconesTema} />
          <Text style={styles.tituloTexto}>Informações da conta</Text>
        </View>
        <View style={styles.divisor} />
        {informacoes.map((informacao, index) => (
          <View
            key={informacao.chave}
            style={[styles.linhaInformacao, index === informacoes.length - 1 && styles.ultimaLinha]}
          >
            <View style={styles.iconeInformacao}>
              <MaterialCommunityIcons name={informacao.icone} size={20} color={cores.IconesTema} />
            </View>
            <View style={styles.textosInformacao}>
              <Text style={styles.rotulo}>{informacao.rotulo}</Text>
              <Text style={styles.valor}>{informacao.valor}</Text>
            </View>
          </View>
        ))}
      </View>
    </>
  );
}

function estilosPainel(cores) {
  return {
    hero: {
      alignItems: "center",
      width: "100%",
      paddingHorizontal: 20,
      paddingVertical: 22,
      borderRadius: 22,
      backgroundColor: cores.Barras,
      marginBottom: 16,
    },
    avatarRing: {
      width: 96,
      height: 96,
      padding: 5,
      borderRadius: 48,
      backgroundColor: cores.FundoCard,
      marginBottom: 12,
    },
    avatar: {
      width: 86,
      height: 86,
      borderRadius: 43,
      backgroundColor: cores.FundoTabela,
    },
    avatarPlaceholder: {
      width: 86,
      height: 86,
      borderRadius: 43,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: cores.FundoTabela,
    },
    avatarLetter: {
      color: cores.Titulo,
      fontSize: 36,
      fontWeight: "800",
    },
    eyebrow: {
      color: cores.IconesPadrao,
      opacity: 0.78,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1.1,
    },
    nome: {
      maxWidth: "100%",
      marginTop: 3,
      color: cores.IconesPadrao,
      fontSize: 22,
      lineHeight: 28,
      fontWeight: "800",
      textAlign: "center",
    },
    apoio: {
      marginTop: 4,
      color: cores.IconesPadrao,
      opacity: 0.8,
      fontSize: 12,
      lineHeight: 17,
      textAlign: "center",
    },
    cardInformacoes: {
      width: "100%",
      paddingHorizontal: 15,
      paddingTop: 15,
      paddingBottom: 3,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: cores.InputBorda,
      backgroundColor: cores.FundoCard,
      marginBottom: 14,
    },
    tituloSecao: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingHorizontal: 2,
      paddingBottom: 13,
    },
    tituloTexto: {
      color: cores.Titulo,
      fontSize: 16,
      fontWeight: "800",
    },
    divisor: {
      height: 1,
      backgroundColor: cores.InputBorda,
    },
    linhaInformacao: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 65,
      paddingVertical: 9,
      borderBottomWidth: 1,
      borderBottomColor: cores.InputBorda,
    },
    ultimaLinha: {
      borderBottomWidth: 0,
    },
    iconeInformacao: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: cores.FundoTabela,
    },
    textosInformacao: {
      flex: 1,
      minWidth: 0,
    },
    rotulo: {
      color: cores.TextoSecundario,
      fontSize: 11,
      lineHeight: 15,
      fontWeight: "600",
    },
    valor: {
      marginTop: 2,
      color: cores.Titulo,
      fontSize: 14,
      lineHeight: 19,
      fontWeight: "600",
    },
  };
}
