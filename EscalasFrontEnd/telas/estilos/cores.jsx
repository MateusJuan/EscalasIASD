import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export const temaClaro = {
  FundoDeTela: "#F3F6F8",
  FundoCard: "#ffffff",
  FundoInput: "#FFFFFF",
  Titulo: "#182B3A",
  Subtitulo: "#405566",
  Texto: "#263B4A",
  TextoSecundario: "#6B7E8B",
  InputPlaceholder: "#8494A0",
  InputBorda: "#D7E0E6",
  InputTexto: "#203342",
  ListasBordas: "#E1E8ED",
  BotaoPadrao: "#26716F",
  BotaoTexto: "#ffffff",
  ModalFundo: "rgba(0, 0, 0, 0.5)",
  ModalErro: "#C64F54",
  ModalSucesso: "#24846E",
  Icones: "#6C7F8D",
  IconesPadrao: "#ffffff",
  IconesTema: "#286A6B",
  Barras: "#203B4A",
  FundoTabela: "#FFFFFF",
  ModalContainer: "#ffffff",
  TextoPrincipal: "#111111",
};

export const temaEscuro = {
  FundoDeTela: "#101A22",
  FundoCard: "#192832",
  FundoInput: "#1C2B35",
  Titulo: "#F0F5F7",
  Subtitulo: "#C2D0D7",
  Texto: "#E4EDF1",
  TextoSecundario: "#9FB0BA",
  InputPlaceholder: "#8498A4",
  InputBorda: "#344954",
  InputTexto: "#F0F5F7",
  ListasBordas: "#2C404A",
  BotaoPadrao: "#31837E",
  BotaoTexto: "#ffffff",
  ModalFundo: "rgba(0, 0, 0, 0.65)",
  ModalErro: "#C64F54",
  ModalSucesso: "#24846E",
  Icones: "#A5B6C0",
  IconesPadrao: "#ffffff",
  IconesTema: "#8FD0C2",
  Barras: "#172B35",
  FundoTabela: "#192A34",
  ModalContainer: "#1B2B35",
  TextoPrincipal: "#F0F5F7",
};

export function obterCores(scheme) {
  return scheme === "dark" ? temaEscuro : temaClaro;
}

const TemaContext = createContext({
  cores: temaClaro,
  escuro: false,
  scheme: "light",
});

export function TemaProvider({ children }) {
  const schemeHook = useColorScheme();
  const [schemeManual, setSchemeManual] = useState(
    Appearance.getColorScheme() === "dark" ? "dark" : "light"
  );

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSchemeManual(colorScheme === "dark" ? "dark" : "light");
    });
    return () => sub.remove();
  }, []);

  const scheme = (schemeHook || schemeManual) === "dark" ? "dark" : "light";
  const escuro = scheme === "dark";
  const cores = useMemo(() => obterCores(scheme), [scheme]);
  const value = useMemo(() => ({ cores, escuro, scheme }), [cores, escuro, scheme]);
  return <TemaContext.Provider value={value}>{children}</TemaContext.Provider>;
}

export function useTema() {
  return useContext(TemaContext);
}

export function useCores() {
  return useTema().cores;
}

export function useEstilos(factory) {
  const cores = useCores();
  return useMemo(() => StyleSheet.create(factory(cores)), [cores, factory]);
}

const cores = new Proxy(temaClaro, {
  get(_, prop) {
    return obterCores(Appearance.getColorScheme())[prop];
  },
});

export default cores;
