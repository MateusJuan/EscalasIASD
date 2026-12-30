import { Modal, ScrollView, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useCores, useEstilos } from "../estilos/cores";

export default function ModalFeedback({
  visible,
  tipo = "erro",
  mensagem,
  onRequestClose,
}) {
  const cores = useCores();
  const styles = useEstilos(estilosModalFeedback);
  const sucesso = tipo === "sucesso";
  const corEstado = sucesso ? cores.ModalSucesso : cores.ModalErro;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose || (() => {})}
    >
      <View style={styles.overlay} accessibilityViewIsModal>
        <View style={styles.cartao}>
          <View style={[styles.iconeFundo, { borderColor: corEstado }]}>
            <Feather
              name={sucesso ? "check" : "alert-circle"}
              size={26}
              color={corEstado}
            />
          </View>
          <Text style={styles.titulo}>
            {sucesso ? "Tudo certo" : "Não foi possível concluir"}
          </Text>
          <ScrollView style={styles.mensagemScroll} bounces={false}>
            <Text style={styles.mensagem}>{mensagem}</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function estilosModalFeedback(cores) {
  return {
    overlay: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
      backgroundColor: cores.ModalFundo,
    },
    cartao: {
      width: "100%",
      maxWidth: 400,
      maxHeight: "82%",
      alignItems: "center",
      paddingHorizontal: 24,
      paddingTop: 24,
      paddingBottom: 22,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: cores.ListasBordas,
      backgroundColor: cores.ModalContainer,
    },
    iconeFundo: {
      width: 56,
      height: 56,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 28,
      borderWidth: 1,
      backgroundColor: cores.FundoDeTela,
    },
    titulo: {
      marginTop: 16,
      color: cores.Titulo,
      fontSize: 19,
      fontWeight: "700",
      textAlign: "center",
    },
    mensagemScroll: {
      width: "100%",
      marginTop: 8,
    },
    mensagem: {
      color: cores.TextoSecundario,
      fontSize: 15,
      lineHeight: 22,
      textAlign: "center",
    },
  };
}
