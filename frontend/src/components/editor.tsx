import { parseBackup } from "../lib/backup";
import React, { useState } from "react";
import { Button, Modal } from "./ui";
import {
  cats,
  uid,
  invoice,
  detach,
  cents,
  today,
  current,
  month,
  onDay,
  br,
  money,
  plan,
  type Book,
  type Entry,
  type Card,
  type Account,
  type Goal,
  type Budget,
} from "../lib/finance";
import { readTransactions, avatar, backup } from "../lib/files";
export type Edit = {
  kind:
    | "Lançamento"
    | "Conta"
    | "Cartão"
    | "Meta"
    | "Orçamento"
    | "Perfil"
    | "Importar"
    | "Simulador"
    | "Série mensal";
  item?: Entry | Account | Card | Goal | Budget;
  day?: string;
};
export type Save = (b: Book) => Promise<void>;
export function Editor({
  b,
  m,
  edit,
  save,
  close,
}: {
  b: Book;
  m: string;
  edit: Edit;
  save: Save;
  close: () => void;
}) {
  const { kind: k, item } = edit,
    x = item as (Entry & Card & Goal & Budget & Account) | undefined;
  const [type, setType] = useState(
      (x?.Amount || -1) > 0 ? "Receita" : "Despesa",
    ),
    [card, setCard] = useState(x?.Card || ""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [file, setFile] = useState<File>(),
    [rows, setRows] = useState<Entry[]>([]),
    [account, setAccount] = useState(x?.Account || b.Accounts[0].ID),
    [duplicates, setDup] = useState(0),
    [sim, setSim] = useState<Goal>(),
    [photo, setPhoto] = useState(b.Photo);
  const id = x?.ID || uid(),
    series = k === "Série mensal",
    date = edit.day || (m === current ? today : m + "-01");
  const input = (
    name: string,
    title: string,
    v: string | number = "",
    type = "text",
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <label>
      {title}
      <input
        required
        maxLength={60}
        name={name}
        type={type}
        defaultValue={v}
        {...props}
      />
    </label>
  );
  const cash = (name: string, title: string, n?: number) =>
    input(
      name,
      title,
      n === undefined ? "" : (n / 100).toFixed(2).replace(".", ","),
      "text",
      { inputMode: "decimal", placeholder: "0,00" },
    );
  const cat = (
    <label>
      Categoria
      <select name="cat" defaultValue={x?.Category || cats[1]}>
        {Array.from(
          new Set([...cats, ...b.Entries.map((e) => e.Category)]),
        ).map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  );
  const acc = (
    <label>
      Conta
      <select
        value={account}
        onChange={(e) => {
          setAccount(e.target.value);
          setRows([]);
        }}
      >
        {b.Accounts.map((a) => (
          <option key={a.ID} value={a.ID}>
            {a.Name}
          </option>
        ))}
      </select>
    </label>
  );
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (
      !window.confirm(
        series
          ? "Excluir a série e suas ocorrências não individualizadas?"
          : "Excluir este registro?",
      )
    )
      return;
    await run(async () => {
      const n = structuredClone(b);
      if (k === "Conta") {
        if (
          n.Accounts.length === 1 ||
          n.Entries.some((e) => e.Account === id) ||
          n.Cards.some((c) => c.Account === id)
        )
          throw Error(
            "Mantenha uma conta e remova os vínculos antes de excluir.",
          );
        n.Accounts = n.Accounts.filter((a) => a.ID !== id);
      }
      if (k === "Cartão") {
        if (n.Entries.some((e) => e.Card === id))
          throw Error("Este cartão possui lançamentos.");
        n.Cards = n.Cards.filter((a) => a.ID !== id);
      }
      if (k === "Meta") n.Goals = n.Goals.filter((a) => a.ID !== id);
      if (k === "Orçamento")
        n.Budgets = n.Budgets.filter(
          (a) => a.Month !== m || a.Category !== x?.Category,
        );
      if (k === "Lançamento" || series) detach(n, x!);
      await save(n);
    });
  }
  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget),
      val = (s: string) => String(fd.get(s) || "").trim(),
      positive = (s: string) => {
        const v = cents(val(s));
        if (v <= 0) throw Error("Use um valor maior que zero.");
        return v;
      };
    run(async () => {
      const n = structuredClone(b),
        Name = val("name"),
        Date = val("date"),
        Category = val("cat");
      if (k === "Perfil") {
        n.Name = Name;
        n.Photo = photo;
      }
      if (k === "Conta")
        n.Accounts = [
          ...n.Accounts.filter((a) => a.ID !== id),
          { Name, ID: id, Balance: cents(val("balance")) },
        ];
      if (k === "Cartão") {
        if (x && account !== x.Account && b.Entries.some((e) => e.Card === id))
          throw Error("Cartão com histórico. Mantenha a conta original.");
        n.Cards = [
          ...n.Cards.filter((c) => c.ID !== id),
          {
            Name,
            ID: id,
            Account: account,
            Limit: positive("limit"),
            Due: +val("due"),
            Close: +val("close"),
          },
        ];
      }
      if (k === "Meta" || k === "Simulador") {
        const g = {
          Name,
          ID: id,
          Date,
          Saved: cents(val("saved")),
          Target: positive("target"),
        };
        if (g.Saved < 0)
          throw Error("O valor guardado deve ser positivo ou zero.");
        if (k === "Simulador") {
          setSim(g);
          return;
        }
        n.Goals = [...n.Goals.filter((g) => g.ID !== id), g];
      }
      if (k === "Orçamento") {
        if (
          n.Budgets.some(
            (v) =>
              v.Month === m &&
              v.Category === Category &&
              Category !== x?.Category,
          )
        )
          throw Error("Edite o orçamento que já existe para essa categoria.");
        n.Budgets = [
          ...n.Budgets.filter(
            (v) => v.Month !== m || v.Category !== x?.Category,
          ),
          { Month: m, Category, Limit: positive("limit") },
        ];
      }
      if (k === "Lançamento" || series) {
        const c = n.Cards.find((a) => a.ID === card),
          amount = positive("amount"),
          parts = +val("parts") || 1;
        if (amount < parts)
          throw Error("O total deve cobrir ao menos um centavo por parcela.");
        if (x) detach(n, x);
        for (let i = 0; i < parts; i++)
          n.Entries.push({
            Name: parts > 1 ? Name + " (" + (i + 1) + "/" + parts + ")" : Name,
            ID: series ? id : uid(),
            Account: c?.Account || account,
            Category,
            Amount:
              (type === "Receita" ? 1 : -1) *
              (Math.floor(amount / parts) + (i < amount % parts ? 1 : 0)),
            Card: card,
            Date: c && !x ? invoice(Date, c, i) : Date,
            Paid: series ? x?.Paid || false : val("paid") === "on" && i === 0,
            Repeat: series || val("repeat") === "on",
            Skip: series ? x?.Skip || [] : [],
          });
      }
      if (k === "Importar") {
        if (!file) throw Error("Escolha um arquivo.");
        if (!rows.length) {
          const text = await file.text();
          if (file.name.toLowerCase().endsWith(".json")) {
            const data = parseBackup(text);
            if (!data.Accounts?.length || !Array.isArray(data.Entries))
              throw Error("Backup inválido.");
            if (
              confirm(
                "Substituir todos os dados por este backup de " +
                  data.Entries.length +
                  " lançamentos?",
              )
            )
              await save(data);
            return;
          }
          const imported = readTransactions(text, account);
          const key = (e: Entry) =>
            JSON.stringify([e.Account, e.Date, e.Name, e.Amount]);
          const existing = new Set(n.Entries.map(key));
          const fresh = imported.filter((e) => {
            const k = key(e);
            if (existing.has(k)) return false;
            existing.add(k);
            return true;
          });
          if (!fresh.length) throw Error("Todos os registros já existem.");
          setDup(imported.length - fresh.length);
          setRows(fresh);
          return;
        }
        n.Entries.push(...rows);
      }
      await save(n);
    });
  }
  return (
    <Modal title={k} close={close}>
      <form onSubmit={submit} className="stack">
        {k === "Perfil" && (
          <div className="row">
            {photo && <img src={photo} className="avatar" alt="Perfil" />}
            <label>
              Foto
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) run(async () => setPhoto(await avatar(f)));
                }}
              />
            </label>
            {photo && (
              <button type="button" onClick={() => setPhoto("")}>
                Remover
              </button>
            )}
          </div>
        )}
        {k !== "Orçamento" &&
          k !== "Importar" &&
          input(
            "name",
            k === "Lançamento" || series ? "Descrição" : "Nome",
            k === "Perfil" ? b.Name : x?.Name || "",
          )}
        {k === "Perfil" && (
          <Button variant="outline" type="button" onClick={() => backup(b)}>
            Baixar backup dos dados (.json)
          </Button>
        )}
        {k === "Conta" && cash("balance", "Saldo inicial", x?.Balance || 0)}
        {k === "Cartão" && (
          <>
            {acc}
            {cash("limit", "Limite do cartão", x?.Limit)}
            <div className="pair">
              {input("close", "Dia de fechamento", x?.Close || 5, "number", {
                min: 1,
                max: 31,
              })}
              {input("due", "Dia de vencimento", x?.Due || 12, "number", {
                min: 1,
                max: 31,
              })}
            </div>
            <small>
              Não informe número, código de segurança ou senha. Alterações valem
              para novas compras.
            </small>
          </>
        )}
        {(k === "Meta" || k === "Simulador") && (
          <>
            {cash("target", "Valor da meta", x?.Target)}
            {cash("saved", "Já guardado", x?.Saved || 0)}
            {input(
              "date",
              "Prazo",
              x?.Date || onDay(month(current, 6), 1),
              "date",
              { min: k === "Simulador" ? today : undefined },
            )}
            <small>O progresso é manual e não movimenta contas.</small>
            {sim && (
              <div className="callout">
                Para {sim.Name}, faltam{" "}
                {money(Math.max(0, sim.Target - sim.Saved))}.
                <b>
                  {money(plan(sim))} por mês até {br(sim.Date)}
                </b>
                <p>
                  Com mais 3 meses,{" "}
                  {money(plan({ ...sim, Date: month(sim.Date, 3) + "-01" }))}{" "}
                  por mês.
                </p>
                <small>Inclui o mês atual, sem rendimentos.</small>
              </div>
            )}
          </>
        )}
        {k === "Orçamento" && (
          <>
            {cat}
            {cash("limit", "Limite de gastos", x?.Limit)}
          </>
        )}
        {(k === "Lançamento" || series) && (
          <>
            <div className="pair">
              <label>
                Tipo
                <select
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value);
                    setCard("");
                  }}
                >
                  <option>Despesa</option>
                  <option>Receita</option>
                </select>
              </label>
              {cash(
                "amount",
                "Valor total",
                x ? Math.abs(x.Amount) : undefined,
              )}
            </div>
            {cat}
            {type === "Despesa" && !series && b.Cards.length > 0 && (
              <label>
                Pagamento
                <select value={card} onChange={(e) => setCard(e.target.value)}>
                  <option value="">Direto na conta</option>
                  {b.Cards.map((c) => (
                    <option value={c.ID} key={c.ID}>
                      {c.Name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!card && acc}
            {input(
              "date",
              card ? (x ? "Vencimento da parcela" : "Data da compra") : "Data",
              x?.Date || date,
              "date",
            )}
            {card &&
              !x &&
              input("parts", "Parcelas mensais", 1, "number", {
                min: 1,
                max: 60,
              })}
            {!series && (
              <label className="check">
                <input
                  type="checkbox"
                  name="paid"
                  defaultChecked={x?.Paid ?? (!card && date <= today)}
                  key={card}
                />
                {card ? "Primeira parcela paga" : "Já realizado"}
              </label>
            )}
            {!card && !x && !series && (
              <label className="check">
                <input type="checkbox" name="repeat" />
                Repetir todo mês como pendente
              </label>
            )}
            {x?.source && (
              <small>
                A edição afeta somente esta ocorrência. Para alterar a série,
                abra Recorrências.
              </small>
            )}
            {series && (
              <small>
                A alteração vale para todas as ocorrências não individualizadas.
              </small>
            )}
          </>
        )}
        {k === "Importar" && (
          <>
            {acc}
            <label>
              Arquivo CSV, OFX ou backup JSON
              <input
                type="file"
                required
                accept=".csv,.ofx,.json"
                onChange={(e) => {
                  setFile(e.target.files?.[0]);
                  setRows([]);
                }}
              />
            </label>
            <small>
              CSV em UTF-8 com Data, Descrição e Valor. Use valores negativos
              nas despesas. Um backup JSON substitui os dados atuais após
              confirmação.
            </small>
            {!!rows.length && (
              <>
                <b>
                  {rows.length} novos · {duplicates} repetidos ignorados
                </b>
                <div className="preview">
                  {rows.map((e) => (
                    <div className="row" key={e.ID}>
                      {br(e.Date)} {e.Name}
                      <b>{money(e.Amount)}</b>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="row">
          {x && (
            <button type="button" className="negative" onClick={remove}>
              Excluir
            </button>
          )}
          <Button className="ml-auto" disabled={busy}>
            {busy
              ? "Aguarde…"
              : k === "Simulador"
                ? "Calcular"
                : k === "Importar"
                  ? rows.length
                    ? "Confirmar importação"
                    : "Conferir arquivo"
                  : "Salvar"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
