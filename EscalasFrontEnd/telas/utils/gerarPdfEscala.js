import * as Print from "expo-print";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

function escaparHtml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatarData(data) {
  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function montarHtml({ escalas, ministerio, mes, ano, igreja, geradoPor }) {
  const tituloMes = new Date(ano, mes - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
  const linhas = [...escalas]
    .sort((a, b) => a.data - b.data || String(a.pessoa_nome).localeCompare(String(b.pessoa_nome), "pt-BR"))
    .map((escala) => `
      <tr>
        <td>${escaparHtml(escala.data.toLocaleDateString("pt-BR", { weekday: "long" }).replace(/^./, (letra) => letra.toLocaleUpperCase("pt-BR")))}</td>
        <td class="data">${formatarData(escala.data)}</td>
        <td>${escaparHtml(escala.pessoa_nome || "Nome não informado")}</td>
      </tr>
    `)
    .join("");

  return `<!doctype html>
    <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>
          @page { size: A4; margin: 34px; }
          * { box-sizing: border-box; }
          body { margin: 0; color: #203342; font-family: Arial, Helvetica, sans-serif; }
          .topo { padding: 22px 24px; border-radius: 14px; color: white; background: #203b4a; }
          .marca { margin: 0 0 8px; font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: #b6ded5; }
          h1 { margin: 0; font-size: 24px; }
          .subtitulo { margin: 7px 0 0; color: #e3edf0; font-size: 14px; }
          .resumo { display: flex; gap: 10px; margin: 18px 0 22px; }
          .resumo-item { flex: 1; padding: 12px 14px; border: 1px solid #dce6e9; border-radius: 10px; }
          .resumo-item small { display: block; margin-bottom: 5px; color: #71818a; font-size: 10px; text-transform: uppercase; }
          .resumo-item strong { font-size: 13px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { padding: 10px 12px; color: white; background: #26716f; text-align: left; }
          th:first-child { border-radius: 8px 0 0 0; }
          th:last-child { border-radius: 0 8px 0 0; }
          td { padding: 11px 12px; border-bottom: 1px solid #e4ebee; }
          tr:nth-child(even) td { background: #f5f8f9; }
          td.data { font-weight: 700; white-space: nowrap; }
          .rodape { margin-top: 22px; padding-top: 12px; border-top: 1px solid #e1e8ed; color: #71818a; font-size: 10px; }
        </style>
      </head>
      <body>
        <header class="topo">
          <p class="marca">Sistema de Escalas</p>
          <h1>Escala do ministério</h1>
          <p class="subtitulo">${escaparHtml(ministerio)} · ${escaparHtml(tituloMes)}</p>
        </header>
        <section class="resumo">
          <div class="resumo-item"><small>Igreja</small><strong>${escaparHtml(igreja || "Não informada")}</strong></div>
          <div class="resumo-item"><small>Ministério</small><strong>${escaparHtml(ministerio)}</strong></div>
          <div class="resumo-item"><small>Escalas no mês</small><strong>${escalas.length}</strong></div>
        </section>
        <table>
          <thead><tr><th>Dia</th><th>Data</th><th>Pessoa escalada</th></tr></thead>
          <tbody>${linhas}</tbody>
        </table>
        <footer class="rodape">Gerado em ${escaparHtml(new Date().toLocaleString("pt-BR"))}${geradoPor ? ` · por ${escaparHtml(geradoPor)}` : ""}</footer>
      </body>
    </html>`;
}

export async function gerarPdfEscala(opcoes) {
  const html = montarHtml(opcoes);
  const compartilhamentoDisponivel = await Sharing.isAvailableAsync();
  const arquivo = await Print.printToFileAsync({
    html,
    margins: { top: 34, right: 34, bottom: 34, left: 34 },
    // No Android, stage a copy under the app's documents directory before sharing.
    base64: compartilhamentoDisponivel && Platform.OS === "android",
  });
  let uriFinal = arquivo.uri;

  if (compartilhamentoDisponivel) {
    const tituloMes = new Date(opcoes.ano, opcoes.mes - 1, 1).toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });
    if (Platform.OS === "android") {
      if (!FileSystem.documentDirectory || !arquivo.base64) {
        throw new Error("Não foi possível preparar o PDF para compartilhamento.");
      }

      const nomeMinisterio = String(opcoes.ministerio || "ministerio")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "ministerio";
      const mes = String(opcoes.mes).padStart(2, "0");
      uriFinal = `${FileSystem.documentDirectory}escala-${nomeMinisterio}-${opcoes.ano}-${mes}.pdf`;
      await FileSystem.writeAsStringAsync(uriFinal, arquivo.base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
    }

    await Sharing.shareAsync(uriFinal, {
      mimeType: "application/pdf",
      UTI: ".pdf",
      dialogTitle: `Escala ${opcoes.ministerio} - ${tituloMes}`,
    });
  } else {
    await Print.printAsync({ html });
  }

  return uriFinal;
}
