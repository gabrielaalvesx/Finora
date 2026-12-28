import type { Book } from "./finance";

// Não envie um backup de outro formato ao servidor e proteja a sessão de demonstração.
export function parseBackup(text: string): Book {
  const b = JSON.parse(text);
  if (
    !b ||
    typeof b.Name !== "string" ||
    !b.Name.trim() ||
    typeof b.Photo !== "string" ||
    (b.Photo && !b.Photo.startsWith("data:image/jpeg;base64,")) ||
    !b.Accounts?.length
  )
    throw Error("Selecione um backup JSON gerado pelo Finora.");
  const schemas: Record<string, [string[], string[]]> = {
    Accounts: [["ID", "Name"], ["Balance"]],
    Goals: [
      ["ID", "Name", "Date"],
      ["Target", "Saved"],
    ],
    Budgets: [["Month", "Category"], ["Limit"]],
    Cards: [
      ["ID", "Name", "Account"],
      ["Limit", "Close", "Due"],
    ],
    Entries: [
      ["ID", "Name", "Account", "Category", "Date", "Card"],
      ["Amount"],
    ],
  };
  for (const [key, [strings, numbers]] of Object.entries(schemas)) {
    const rows: unknown[] = b[key];
    if (
      !Array.isArray(rows) ||
      rows.some((row) => {
        const r = row as Record<string, unknown>;
        return (
          !r ||
          strings.some((k) => typeof r[k] !== "string") ||
          numbers.some((k) => !Number.isSafeInteger(r[k])) ||
          (key === "Entries" &&
            (typeof r.Paid !== "boolean" ||
              typeof r.Repeat !== "boolean" ||
              !!r.source ||
              (r.Skip != null && !Array.isArray(r.Skip))))
        );
      })
    )
      throw Error("Backup inválido. Confira a seção " + key + ".");
  }
  return b as Book;
}
