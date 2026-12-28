import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  CreditCard,
  Target,
  ChartNoAxesCombined,
  CalendarDays,
  RefreshCw,
  Settings2,
  Bell,
  Menu,
  Sun,
  Moon,
  ChevronRight,
  ChevronLeft,
  Plus,
  LogOut,
  ChartPie,
  ArrowUpRight,
  ArrowDownLeft,
  FileUp,
  Search,
  Check,
  Ellipsis,
  Plane,
  ShieldCheck,
  Sparkles,
  X,
  EyeOff,
  Eye,
  Landmark,
} from "lucide-react";
import { History, Metrics, Donut } from "./components/charts";
import { Login, Logo } from "./components/login";
import { Button, Modal } from "./components/ui";
import { Editor, type Edit } from "./components/editor";
import { api } from "./lib/api";
import { report, pdfReport } from "./lib/files";
import {
  type Session,
  type Entry,
  type Book,
  stats,
  month,
  label,
  current,
  money,
  br,
  days,
  detach,
  uid,
  entries,
  byCategory,
  sum,
  plan,
  today,
  onDay,
  pad,
  color,
} from "./lib/finance";
const nav = [
  ["Visão geral", LayoutDashboard],
  ["Transações", ArrowLeftRight],
  ["Contas", Wallet],
  ["Cartões", CreditCard],
  ["Orçamentos", ChartPie],
  ["Metas", Target],
  ["Calendário", CalendarDays],
  ["Recorrências", RefreshCw],
  ["Relatórios", ChartNoAxesCombined],
  ["Perfil", Settings2],
] as const;
const subtitles = [
  "Acompanhe sua vida financeira em um só lugar.",
  "Consulte e organize suas movimentações.",
  "Saldos iniciais e movimentações realizadas até o mês selecionado.",
  "Compras parceladas e faturas por vencimento.",
  "Acompanhe o uso dos limites mensais, incluindo pendências.",
  "Defina prazos e atualize os valores guardados.",
  "Selecione um dia para consultar ou adicionar lançamentos.",
  "Gerencie os lançamentos que se repetem mensalmente.",
  "Compare seus resultados e exporte os lançamentos.",
  "Gerencie sua conta e suas preferências.",
];
function App() {
  const [session, set] = useState<Session | null>(),
    [err, fail] = useState("");
  useEffect(() => {
    api("book")
      .then(set)
      .catch((e) => {
        if (e.message === "Entre novamente.") set(null);
        else fail(e.message);
      });
  }, []);
  if (err)
    return (
      <div className="empty">
        {err}
        <button className="link" onClick={() => location.reload()}>
          Tentar novamente
        </button>
      </div>
    );
  if (session === undefined) return <div className="skeleton" />;
  return session ? <Dashboard s={session} set={set} /> : <Login enter={set} />;
}
function Dashboard({
  s,
  set,
}: {
  s: Session;
  set: (s: Session | null) => void;
}) {
  const [page, pageTo] = useState(0),
    [m, setMonth] = useState(current),
    [dark, theme] = useState(localStorage.theme === "dark"),
    [hidden, hide] = useState(false),
    [menu, open] = useState(false),
    [edit, show] = useState<Edit>(),
    [toast, notify] = useState(""),
    [alerts, bell] = useState(false),
    [q, query] = useState(""),
    [filter, choose] = useState("Todos"),
    [account, selectAccount] = useState(""),
    [day, pick] = useState(+today.slice(-2)),
    [annual, period] = useState(false),
    [code, remember] = useState(s.code);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.theme = dark ? "dark" : "light";
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => notify(""), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const b = s.data,
    trial = !s.email,
    st = stats(b, m),
    prev = stats(b, month(m, -1)),
    fmt = (v: number) => (hidden ? "••••••" : money(v));
  const pending = st.all.filter((e) => !e.Paid).reverse(),
    budgets = b.Budgets.filter((v) => v.Month === m),
    groups = byCategory(st.all),
    spent = (cat: string) => groups.find((g) => g.name === cat)?.value || 0;
  const warnings = budgets.filter((v) => spent(v.Category) >= v.Limit);
  const year = m.slice(0, 4),
    yearRows =
      page === 8 && annual
        ? Array.from({ length: 12 }, (_, i) =>
            entries(b, year + "-" + pad(12 - i)),
          ).flat()
        : st.all;
  function go(n: number) {
    pageTo(n);
    open(false);
    query("");
    choose("Todos");
    selectAccount("");
    period(false);
    window.scrollTo(0, 0);
  }
  async function save(n: Book) {
    if (trial) set({ ...s, data: n });
    else
      set(await api("book", { revision: s.revision, email: s.email, data: n }));
    show(undefined);
    notify(trial ? "Demonstração atualizada" : "Alterações salvas");
  }
  function change(e: Entry, copy: Book) {
    detach(copy, e);
    const updated = { ...e, ID: uid(), Paid: !e.Paid, Repeat: false, Skip: [] };
    delete updated.source;
    copy.Entries.push(updated);
  }
  function mark(es: Entry[]) {
    const n = structuredClone(b);
    es.forEach((e) => change(e, n));
    save(n).catch((e) => notify(e.message));
  }
  const filtered = st.all.filter(
    (e) =>
      (!account || e.Account === account) &&
      [e.Name, e.Category].join(" ").toLowerCase().includes(q.toLowerCase()) &&
      (filter === "Todos" ||
        (filter === "Pendentes"
          ? !e.Paid
          : filter === "Realizados"
            ? e.Paid
            : filter === "Receitas"
              ? e.Amount > 0
              : e.Amount < 0)),
  );
  const empty = (msg: string) => <p className="empty">{msg}</p>;
  const line = (e: Entry, series = false) => (
    <div className="line" key={e.ID + e.Date}>
      <span className={"chip " + (e.Amount > 0 ? "pos" : "neg")}>
        {e.Amount > 0 ? <ArrowDownLeft /> : <ArrowUpRight />}
      </span>
      <button
        className="info"
        onClick={() =>
          show({ kind: series ? "Série mensal" : "Lançamento", item: e })
        }
      >
        <b>{e.Name}</b>
        <small>
          {br(e.Date)} · {e.Category} ·{" "}
          {b.Accounts.find((a) => a.ID === e.Account)?.Name}
        </small>
      </button>
      {!series && (
        <button
          className={"status " + (e.Paid ? "paid" : "")}
          title={e.Paid ? "Marcar pendente" : "Confirmar realização"}
          onClick={() => mark([e])}
        >
          {e.Paid ? "Realizado" : e.Date < today ? "Atrasado" : "Pendente"}
        </button>
      )}
      <b className={e.Amount > 0 ? "positive" : ""}>{fmt(e.Amount)}</b>
      <button
        title="Editar"
        aria-label={"Editar " + e.Name}
        onClick={() =>
          show({ kind: series ? "Série mensal" : "Lançamento", item: e })
        }
      >
        <Ellipsis size={18} />
      </button>
    </div>
  );
  const progress = (n: number, t: number) => (
    <div className="track">
      <div
        style={{
          width: Math.min(100, (n / t) * 100) + "%",
          background: n > t ? "#e67b63" : undefined,
        }}
      />
    </div>
  );
  const goals = b.Goals.map((g, i) => (
    <button
      className="goal"
      key={g.ID}
      onClick={() => show({ kind: "Meta", item: g })}
    >
      <div className="row">
        <span className="chip">{i === 0 ? <Plane /> : <ShieldCheck />}</span>
        <b className="mr-auto">{g.Name}</b>
        <b>{hidden ? "—" : Math.floor((g.Saved / g.Target) * 100) + "%"}</b>
      </div>
      {!hidden && progress(g.Saved, g.Target)}
      <div className="row">
        <small>
          {fmt(g.Saved)} de {fmt(g.Target)}
        </small>
        <small>{br(g.Date)}</small>
      </div>
      {page === 5 && (
        <p>
          {g.Saved >= g.Target
            ? "Meta concluída"
            : g.Date < today
              ? "Prazo encerrado"
              : fmt(plan(g)) + " por mês até o prazo"}
        </p>
      )}
    </button>
  ));
  const titles = [
    "Lançamento",
    "Lançamento",
    "Conta",
    "Cartão",
    "Orçamento",
    "Meta",
    "Lançamento",
    "Série mensal",
  ] as const;
  const add = () =>
    show({
      kind: titles[page] || "Lançamento",
      day: page === 6 ? onDay(m, day) : undefined,
    });
  const detail = (text: string, n: number) => (
    <div className="row">
      <small>{text}</small>
      <b>{fmt(n)}</b>
    </div>
  );
  const monthSelect = (
    <div className="month">
      <button
        aria-label="Mês anterior"
        onClick={() => {
          setMonth(month(m, -1));
          pick(1);
        }}
      >
        <ChevronLeft />
      </button>
      <label>
        <CalendarDays size={16} />
        {label(m)}
        <input
          aria-label="Escolher mês"
          type="month"
          value={m}
          onClick={(e) => e.currentTarget.showPicker?.()}
          onChange={(e) => {
            if (e.target.value) {
              setMonth(e.target.value);
              pick(1);
            }
          }}
        />
      </label>
      <button
        aria-label="Próximo mês"
        onClick={() => {
          setMonth(month(m, 1));
          pick(1);
        }}
      >
        <ChevronRight />
      </button>
    </div>
  );
  const avatar = b.Photo ? (
    <img src={b.Photo} className="avatar" alt="" />
  ) : (
    <span className="avatar">
      {b.Name.split(" ")
        .slice(0, 2)
        .map((x) => x[0])
        .join("")
        .toUpperCase()}
    </span>
  );
  const analysis = () => {
    const prior = byCategory(prev.done),
      diff = byCategory(st.done)
        .map((g) => ({
          ...g,
          last: prior.find((v) => v.name === g.name)?.value || 0,
        }))
        .filter((g) => g.last > 0)
        .sort(
          (a, b) => Math.abs(b.value - b.last) - Math.abs(a.value - a.last),
        )[0];
    return (
      <section className="panel advice">
        <h2>
          <Sparkles size={19} />
          Análise do mês
        </h2>
        <p>
          {st.inc
            ? "O resultado representa " +
              ((st.net / st.inc) * 100).toLocaleString("pt-BR", {
                maximumFractionDigits: 1,
              }) +
              "% das receitas realizadas."
            : "Sem receitas realizadas para calcular a taxa de economia."}{" "}
          {diff && diff.value !== diff.last && (
            <>
              Em {diff.name}, os gastos{" "}
              {diff.value > diff.last ? "subiram" : "caíram"}{" "}
              {Math.abs((diff.value / diff.last - 1) * 100)
                .toFixed(1)
                .replace(".", ",")}
              % em relação ao mês anterior.
            </>
          )}
        </p>
        <p>
          {warnings.length
            ? warnings.length + " orçamento(s) atingiram o limite. "
            : ""}
          Considerando as pendências deste mês, o saldo projetado é{" "}
          {fmt(st.total + sum(pending))}.
        </p>
      </section>
    );
  };
  const exports = (list: Entry[]) => (
    <div className="actions">
      {["CSV", "Excel", "PDF"].map((v, i) => (
        <Button
          key={v}
          disabled={hidden || !list.length}
          variant="outline"
          onClick={() =>
            (i === 2
              ? pdfReport(b, list, annual ? year : m)
              : report(b, list, annual ? year : m, i === 1)
            ).catch((e) => notify(e.message))
          }
        >
          {v}
        </Button>
      ))}
    </div>
  );
  return (
    <div className="shell">
      {menu && (
        <button
          aria-label="Fechar menu"
          className="shade"
          onClick={() => open(false)}
        />
      )}
      <aside className={menu ? "open" : ""}>
        <Logo />
        <nav>
          {nav.map(([name, Icon], i) => (
            <React.Fragment key={name}>
              {[0, 4, 8].includes(i) && (
                <small className="group">
                  {i === 0 ? "Principal" : i === 4 ? "Planejamento" : "Geral"}
                </small>
              )}
              <button
                className={page === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {name}
              </button>
            </React.Fragment>
          ))}
        </nav>
        <div className="user">
          <button
            className="flex gap-3 items-center min-w-0"
            onClick={() => go(9)}
          >
            {avatar}
            <div className="info">
              <b>{b.Name}</b>
              <small>{trial ? "Demonstração" : "Conta pessoal"}</small>
            </div>
          </button>
          <button
            title="Sair"
            aria-label="Sair"
            onClick={async () => {
              try {
                if (!trial) await api("logout", {});
                set(null);
              } catch {
                notify("Falha ao sair. Tente novamente.");
              }
            }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main>
        <header>
          <div className="row">
            <button
              className="hamb"
              aria-label="Menu"
              onClick={() => open(true)}
            >
              <Menu />
            </button>
            <div>
              <h1>{nav[page][0]}</h1>
              <p>{subtitles[page]}</p>
            </div>
          </div>
          <div className="actions">
            {trial && <span className="demo">Demonstração</span>}
            <button title="Alternar valores" onClick={() => hide(!hidden)}>
              {hidden ? <EyeOff /> : <Eye />}
            </button>
            <button aria-label="Alternar tema" onClick={() => theme(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              aria-label="Notificações"
              className="relative"
              onClick={() => bell(true)}
            >
              <Bell />
              {!!(pending.length + warnings.length) && <i className="dot" />}
            </button>
          </div>
        </header>
        <div className="toolbar">
          {![5, 7, 9].includes(page) ? (
            monthSelect
          ) : (
            <b>
              {
                [
                  "",
                  "",
                  "",
                  "",
                  "",
                  "Objetivos pessoais",
                  "",
                  "Séries ativas",
                  "",
                  "Conta pessoal",
                ][page]
              }
            </b>
          )}
          <div className="actions">
            {page === 1 && (
              <Button
                variant="outline"
                onClick={() => show({ kind: "Importar" })}
              >
                <FileUp />
                Importar
              </Button>
            )}
            {page === 5 && (
              <Button
                variant="outline"
                onClick={() => show({ kind: "Simulador" })}
              >
                Simular
              </Button>
            )}
            {page < 8 && (
              <Button onClick={add}>
                <Plus />
                {page === 0 ? "Novo lançamento" : titles[page]}
              </Button>
            )}
            {page === 8 && exports(yearRows)}
          </div>
        </div>
        {page === 0 && (
          <>
            <Metrics b={b} m={m} hidden={hidden} toggle={() => hide(!hidden)} />
            {!hidden && (
              <div className="grid2">
                <History b={b} m={m} />
                <Donut done={st.done} />
              </div>
            )}
            <div className="grid2">
              <section className="panel">
                <div className="row">
                  <h2>Últimas transações</h2>
                  <button className="link" onClick={() => go(1)}>
                    Ver todas <ChevronRight />
                  </button>
                </div>
                {st.all.length
                  ? st.all.slice(0, 5).map((e) => line(e))
                  : empty("Adicione seu primeiro lançamento.")}
              </section>
              <section className="panel">
                <div className="row">
                  <h2>Minhas metas</h2>
                  <button className="link" onClick={() => go(5)}>
                    Ver metas <ChevronRight />
                  </button>
                </div>
                {goals.length
                  ? goals.slice(0, 2)
                  : empty("Crie uma meta para acompanhar seu progresso.")}
              </section>
            </div>
            {!hidden && analysis()}
          </>
        )}
        {page === 1 && (
          <section className="panel">
            <div className="filters">
              <label>
                <Search size={17} />
                <input
                  placeholder="Buscar transações"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
              </label>
              <select
                aria-label="Filtro"
                value={filter}
                onChange={(e) => choose(e.target.value)}
              >
                {[
                  "Todos",
                  "Receitas",
                  "Despesas",
                  "Pendentes",
                  "Realizados",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <select
                aria-label="Filtrar conta"
                value={account}
                onChange={(e) => selectAccount(e.target.value)}
              >
                <option value="">Todas as contas</option>
                {b.Accounts.map((a) => (
                  <option key={a.ID} value={a.ID}>
                    {a.Name}
                  </option>
                ))}
              </select>
              {exports(filtered)}
            </div>
            <div className="row">
              <small>{filtered.length} movimentações</small>
              <b>{fmt(sum(filtered))}</b>
            </div>
            {filtered.length
              ? filtered.map((e) => line(e))
              : empty("Nenhuma transação encontrada.")}
          </section>
        )}
        {page === 2 && (
          <div className="tiles">
            {st.accounts.map((a) => (
              <section className="panel stack" key={a.ID}>
                <div className="row">
                  <Landmark />
                  <h2>{a.Name}</h2>
                  <button
                    className="link"
                    onClick={() => show({ kind: "Conta", item: a })}
                  >
                    Editar
                  </button>
                </div>
                <h1>{fmt(a.total)}</h1>
                {detail("Saldo inicial", a.Balance)}
                {detail(
                  "Resultado do mês",
                  sum(st.done.filter((e) => e.Account === a.ID)),
                )}
                <Button
                  variant="outline"
                  onClick={() => {
                    go(1);
                    selectAccount(a.ID);
                  }}
                >
                  Consultar extrato
                </Button>
              </section>
            ))}
          </div>
        )}
        {page === 3 &&
          (b.Cards.length
            ? b.Cards.map((c) => {
                const es = st.all.filter((e) => e.Card === c.ID),
                  due = es.filter((e) => !e.Paid),
                  used = -sum(
                    b.Entries.filter((e) => e.Card === c.ID && !e.Paid),
                  );
                return (
                  <section className="panel stack" key={c.ID}>
                    <div className="row">
                      <h2>
                        <CreditCard />
                        {c.Name}
                      </h2>
                      <button
                        className="link"
                        onClick={() => show({ kind: "Cartão", item: c })}
                      >
                        Editar
                      </button>
                    </div>
                    <small>
                      Fecha dia {c.Close} · Vence dia {c.Due} ·{" "}
                      {b.Accounts.find((a) => a.ID === c.Account)?.Name}
                    </small>
                    {detail("Limite disponível para compras", c.Limit - used)}
                    {!hidden && progress(used, c.Limit)}
                    {detail("Total da fatura", -sum(es))}
                    {detail("Em aberto", -sum(due))}
                    {!!due.length && (
                      <Button
                        onClick={() => {
                          if (
                            confirm(
                              "Confirmar pagamento das parcelas desta fatura?",
                            )
                          )
                            mark(due);
                        }}
                      >
                        Pagar fatura
                      </Button>
                    )}
                    {es.map((e) => line(e))}
                  </section>
                );
              })
            : empty("Cadastre um cartão para acompanhar as faturas."))}
        {page === 4 &&
          (budgets.length ? (
            <div className="tiles">
              {budgets.map((v) => (
                <button
                  className="panel stack"
                  key={v.Category}
                  onClick={() => show({ kind: "Orçamento", item: v })}
                >
                  <div className="row">
                    <h2>
                      <i style={{ background: color(v.Category) }} />
                      {v.Category}
                    </h2>
                    Editar
                  </div>
                  {detail("Gastos", spent(v.Category))}
                  {detail("Limite", v.Limit)}
                  {!hidden && progress(spent(v.Category), v.Limit)}
                  {detail(
                    spent(v.Category) > v.Limit
                      ? "Acima do limite"
                      : "Disponível",
                    Math.abs(v.Limit - spent(v.Category)),
                  )}
                </button>
              ))}
            </div>
          ) : (
            empty("Defina o primeiro limite deste mês.")
          ))}
        {page === 5 && (
          <section className="panel">
            {goals.length
              ? goals
              : empty("Crie uma meta ou faça uma simulação.")}
          </section>
        )}
        {page === 6 && (
          <>
            <section className="panel calendar">
              {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((x) => (
                <b key={x}>{x}</b>
              ))}
              {Array.from(
                { length: new Date(m + "-01T12:00").getDay() },
                (_, i) => (
                  <span key={"s" + i} />
                ),
              )}
              {Array.from({ length: days(m) }, (_, i) => {
                const list = st.all.filter((e) => e.Date === onDay(m, i + 1));
                return (
                  <button
                    key={i}
                    onClick={() => pick(i + 1)}
                    className={i + 1 === day ? "selected" : ""}
                  >
                    {i + 1}
                    {!!list.length && (
                      <small
                        className={
                          list.some((e) => !e.Paid) ? "negative" : "positive"
                        }
                      >
                        {list.length} mov.
                      </small>
                    )}
                  </button>
                );
              })}
            </section>
            <section className="panel">
              <h2>{br(onDay(m, day))}</h2>
              {st.all
                .filter((e) => e.Date === onDay(m, day))
                .map((e) => line(e))}
              <button className="link mt-4" onClick={add}>
                Adicionar neste dia
              </button>
            </section>
          </>
        )}
        {page === 7 && (
          <section className="panel">
            <p>
              O dia se ajusta ao último dia dos meses curtos. Confirme cada
              pagamento em Transações.
            </p>
            {b.Entries.filter((e) => e.Repeat).map((e) => line(e, true))}
          </section>
        )}
        {page === 8 && (
          <>
            <div className="tabs">
              <button
                className={!annual ? "chosen" : ""}
                onClick={() => period(false)}
              >
                Mês
              </button>
              <button
                className={annual ? "chosen" : ""}
                onClick={() => period(true)}
              >
                Ano {year}
              </button>
            </div>
            {!hidden && (
              <div className="grid2">
                <History b={b} m={m} annual={annual} />
                <Donut done={yearRows.filter((e) => e.Paid)} />
              </div>
            )}
            <section className="panel">
              <h2>Resumo · {annual ? year : label(m)}</h2>
              {detail(
                "Receitas realizadas",
                sum(yearRows.filter((e) => e.Paid && e.Amount > 0)),
              )}
              {detail(
                "Despesas pagas",
                -sum(yearRows.filter((e) => e.Paid && e.Amount < 0)),
              )}
              {detail("Resultado", sum(yearRows.filter((e) => e.Paid)))}
              {yearRows.map((e) => line(e))}
            </section>
          </>
        )}
        {page === 9 && (
          <section className="panel stack">
            <div className="flex gap-4 items-center">
              {avatar}
              <div>
                <h2>{b.Name}</h2>
                <small>{s.email || "Sessão temporária"}</small>
              </div>
            </div>
            <Button onClick={() => show({ kind: "Perfil" })}>
              Editar perfil e backup
            </Button>
            <Button
              variant="outline"
              onClick={() => show({ kind: "Importar" })}
            >
              Importar ou restaurar dados
            </Button>
            <Button variant="outline" onClick={() => theme(!dark)}>
              {dark ? "Tema claro" : "Tema escuro"}
            </Button>
            <small>
              Para sair, use o ícone ao lado do seu nome no menu.{" "}
              {trial
                ? "Ao sair, os dados da demonstração são descartados."
                : "O backup contém os dados financeiros em texto simples. Guarde-o em local privado."}
            </small>
          </section>
        )}
      </main>
      {edit && (
        <Editor
          b={b}
          m={m}
          edit={edit}
          save={save}
          close={() => show(undefined)}
        />
      )}
      {alerts && (
        <Modal title="Notificações do mês" close={() => bell(false)}>
          {pending.map((e) => (
            <div key={e.ID} className="row">
              <button
                onClick={() => {
                  bell(false);
                  show({ kind: "Lançamento", item: e });
                }}
              >
                {e.Name} · {br(e.Date)}
              </button>
              <b>{fmt(e.Amount)}</b>
            </div>
          ))}
          {warnings.map((v) => (
            <p key={v.Category}>Limite atingido em {v.Category}</p>
          ))}
          {!pending.length &&
            !warnings.length &&
            empty("Tudo em dia neste mês.")}
        </Modal>
      )}
      {code && (
        <Modal
          title="Guarde seu código de recuperação"
          close={() => remember("")}
        >
          <p>
            Ele só aparece agora. Salve em um local seguro para redefinir a
            senha sem e-mail. O código anterior perde a validade.
          </p>
          <code>{code}</code>
          <Button onClick={() => remember("")}>Já guardei o código</Button>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button onClick={() => notify("")}>
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
