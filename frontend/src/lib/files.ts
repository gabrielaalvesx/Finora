import Papa from "papaparse";
import { br, cents, uid, type Book, type Entry } from "./finance";
export function readTransactions(text: string, account: string) {
  const rows: Entry[] = [];
  function add(
    Date: string,
    Name: string,
    Amount: string,
    Category = "Outros",
    Paid = true,
  ) {
    Date = Date.trim().split("/").reverse().join("-");
    const d = new globalThis.Date(Date + "T12:00Z");
    if (
      !/^\d{4}-\d\d-\d\d$/.test(Date) ||
      isNaN(+d) ||
      d.toISOString().slice(0, 10) !== Date ||
      !Name.trim()
    )
      throw Error("Data ou descrição inválida na linha " + (rows.length + 1));
    const n = cents(Amount);
    if (!n) throw Error("Valor zerado na linha " + (rows.length + 1));
    rows.push({
      ID: uid(),
      Date,
      Name: Name.trim(),
      Amount: n,
      Account: account,
      Category: Category.trim() || "Outros",
      Card: "",
      Repeat: false,
      Paid,
      Skip: [],
    });
  }
  if (/<OFX>/i.test(text)) {
    for (const part of text.split(/<STMTTRN>/i).slice(1)) {
      const block = part.split(/<\/STMTTRN>/i)[0];
      const get = (k: string) =>
        block.match(new RegExp("<" + k + ">([^<\\r\\n]+)", "i"))?.[1].trim() ||
        "";
      const d = get("DTPOSTED");
      add(
        d.slice(0, 4) + "-" + d.slice(4, 6) + "-" + d.slice(6, 8),
        get("MEMO") || get("NAME") || "Movimentação",
        get("TRNAMT"),
      );
    }
  } else {
    const parsed = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) =>
        h
          .trim()
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, ""),
    });
    if (parsed.errors.length)
      throw Error("CSV inconsistente. Confira as colunas e o separador.");
    for (const r of parsed.data) {
      if (!r.data || !r.descricao || !r.valor)
        throw Error("Use as colunas Data, Descrição e Valor.");
      add(
        r.data,
        r.descricao,
        r.valor,
        r.categoria,
        r.status?.toLowerCase() !== "pendente",
      );
    }
  }
  if (!rows.length) throw Error("Nenhuma movimentação encontrada.");
  return rows;
}
function download(data: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function backup(b: Book) {
  download(
    new Blob([JSON.stringify(b)], { type: "application/json" }),
    "finora-backup.json",
  );
}
export async function report(b: Book, es: Entry[], m: string, excel: boolean) {
  const header = ["Data", "Descrição", "Categoria", "Conta", "Status", "Valor"];
  const rows = es.map((e) => [
    br(e.Date),
    e.Name,
    e.Category,
    b.Accounts.find((a) => a.ID === e.Account)?.Name || "",
    e.Paid ? "Pago" : "Pendente",
    e.Amount / 100,
  ]);
  if (!excel) {
    const csv = Papa.unparse(
      [
        header,
        ...rows.map((r) =>
          r.map((v) =>
            typeof v === "number"
              ? v.toFixed(2).replace(".", ",")
              : /^\s*[=+@-]/.test(v)
                ? "'" + v
                : v,
          ),
        ),
      ],
      { delimiter: ";" },
    );
    download(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
      "finora-" + m + ".csv",
    );
    return;
  }
  const Excel = (await import("exceljs")).default,
    wb = new Excel.Workbook(),
    sheet = wb.addWorksheet("Movimentações");
  sheet.addRows([header, ...rows]);
  sheet.columns.forEach((c) => (c.width = 24));
  sheet.getColumn(6).numFmt = '"R$" #,##0.00';
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF007F66" },
  };
  sheet.autoFilter = "A1:F1";
  download(new Blob([await wb.xlsx.writeBuffer()]), "finora-" + m + ".xlsx");
}
export async function avatar(file: File) {
  const img = await createImageBitmap(file),
    c = document.createElement("canvas");
  c.width = c.height = 160;
  const side = Math.min(img.height, img.width);
  c.getContext("2d")!.drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    0,
    0,
    160,
    160,
  );
  img.close();
  return c.toDataURL("image/jpeg", 0.84);
}

export async function pdfReport(b: Book, es: Entry[], period: string) {
  const { jsPDF } = await import("jspdf"),
    { autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF(),
    currency = (v: number) =>
      (v / 100)
        .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
        .replaceAll("\u00a0", " ");
  const paid = es.filter((e) => e.Paid),
    sum = (rows: Entry[]) => rows.reduce((s, e) => s + e.Amount, 0);
  doc.setFillColor("#00554c");
  doc.rect(0, 0, 210, 36, "F");
  doc.setTextColor(255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Finora", 14, 16);
  doc.setFontSize(11);
  doc.text("Extrato financeiro  /  " + period, 14, 26);
  doc.setTextColor("#142338");
  doc.text("Receitas", 14, 49);
  doc.text("Despesas", 78, 49);
  doc.text("Resultado", 145, 49);
  doc.setFont("helvetica", "normal");
  doc.text(currency(sum(paid.filter((e) => e.Amount > 0))), 14, 56);
  doc.text(currency(-sum(paid.filter((e) => e.Amount < 0))), 78, 56);
  doc.text(currency(sum(paid)), 145, 56);
  doc.setFontSize(9);
  doc.text(
    "O resumo inclui somente valores realizados. A tabela inclui as pendências da seleção.",
    14,
    64,
  );
  autoTable(doc, {
    startY: 70,
    head: [["Data", "Descrição", "Categoria", "Conta", "Situação", "Valor"]],
    body: es.map((e) => [
      br(e.Date),
      e.Name,
      e.Category,
      b.Accounts.find((a) => a.ID === e.Account)?.Name || "",
      e.Paid ? "Realizado" : "Pendente",
      currency(e.Amount),
    ]),
    styles: { fontSize: 8, cellPadding: 2.7 },
    columnStyles: {
      0: { cellWidth: 23 },
      5: { halign: "right", cellWidth: 32 },
    },
    headStyles: { fillColor: "#007d64" },
    didDrawPage: ({ pageNumber }) =>
      void doc.text("Finora   /   " + pageNumber, 14, 289),
  });
  doc.save("finora-" + period + ".pdf");
}
