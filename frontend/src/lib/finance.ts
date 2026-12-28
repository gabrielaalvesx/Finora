export type Account = { ID: string; Name: string; Balance: number };
export type Card = {
  ID: string;
  Name: string;
  Account: string;
  Limit: number;
  Close: number;
  Due: number;
};
export type Goal = {
  ID: string;
  Name: string;
  Target: number;
  Saved: number;
  Date: string;
};
export type Budget = { Category: string; Month: string; Limit: number };
export type Entry = {
  ID: string;
  Name: string;
  Account: string;
  Card: string;
  Amount: number;
  Date: string;
  Paid: boolean;
  Category: string;
  Repeat: boolean;
  Skip: string[];
  source?: string;
};
export type Book = {
  Name: string;
  Photo: string;
  Accounts: Account[];
  Cards: Card[];
  Goals: Goal[];
  Budgets: Budget[];
  Entries: Entry[];
};
export type Session = {
  data: Book;
  revision: number;
  email: string;
  code?: string;
};
export const uid = () => crypto.randomUUID();
export const pad = (n: number) => String(n).padStart(2, "0");
const d = new Date();
export const today =
    d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()),
  current = today.slice(0, 7);
export const month = (s: string, n = 0) => {
  const date = new Date(+s.slice(0, 4), +s.slice(5, 7) - 1 + n, 1);
  return date.getFullYear() + "-" + pad(date.getMonth() + 1);
};
export const days = (m: string) =>
  new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
export const onDay = (m: string, n: number) =>
  m + "-" + pad(Math.min(n, days(m)));
export const label = (m: string, short = false) =>
  new Date(m + "-01T12:00")
    .toLocaleString(
      "pt-BR",
      short ? { month: "short" } : { month: "long", year: "numeric" },
    )
    .replace(".", "")
    .replace(" de ", " ")
    .replace(/^./, (c) => c.toUpperCase());
export const br = (s: string) => s.split("-").reverse().join("/");
export const money = (n: number) =>
  (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function cents(s: string) {
  s = s.trim().replace(/^R\$\s*/, "");
  if (s.includes(","))
    s = s.replace(/\.(?=\d{3}(?:\.|,))/g, "").replace(",", ".");
  if (!/^-?\d{1,9}(\.\d{1,2})?$/.test(s))
    throw Error("Confira o valor. Exemplo válido: 1250,90.");
  return Math.round(Number(s) * 100);
}
export const cats = [
  "Moradia",
  "Alimentação",
  "Transporte",
  "Lazer",
  "Saúde",
  "Educação",
  "Compras",
  "Serviços",
  "Salário",
  "Freelance",
  "Outros",
];
export const palette = [
  "#00896d",
  "#6e66db",
  "#f4ac4d",
  "#49a4db",
  "#ed7481",
  "#95b959",
  "#ae7bd3",
  "#59999b",
  "#255d9b",
  "#ce734d",
  "#9ba7b7",
];
export const color = (s: string) => palette[cats.indexOf(s)] || palette.at(-1)!;
export function invoice(date: string, c: Card, n = 0) {
  const closing = month(date, (+date.slice(-2) > c.Close ? 1 : 0) + n);
  return onDay(month(closing, c.Due <= c.Close ? 1 : 0), c.Due);
}
export function entries(b: Book, m: string) {
  const result: Entry[] = [];
  for (const e of b.Entries) {
    if (!e.Repeat) {
      if (e.Date.startsWith(m)) result.push(e);
      continue;
    }
    if (e.Date.slice(0, 7) > m || e.Skip?.includes(m)) continue;
    result.push({
      ...e,
      Date: onDay(m, +e.Date.slice(-2)),
      Paid: e.Date.startsWith(m) && e.Paid,
      source: e.ID,
    });
  }
  return result.sort((a, b) => b.Date.localeCompare(a.Date));
}
export function detach(b: Book, e: Entry) {
  if (e.source) {
    const origin = b.Entries.find((x) => x.ID === e.source)!;
    origin.Skip = [...(origin.Skip || []), e.Date.slice(0, 7)];
  } else b.Entries = b.Entries.filter((x) => x.ID !== e.ID);
}
export const sum = (es: Entry[]) => es.reduce((t, e) => t + e.Amount, 0);
export function stats(b: Book, m: string) {
  const all = entries(b, m),
    done = all.filter((e) => e.Paid),
    inc = sum(done.filter((e) => e.Amount > 0)),
    out = -sum(done.filter((e) => e.Amount < 0));
  const accounts = b.Accounts.map((a) => ({
    ...a,
    total:
      a.Balance +
      sum(
        b.Entries.filter(
          (e) =>
            e.Account === a.ID &&
            e.Paid &&
            e.Date.slice(0, 7) <= m &&
            !e.Skip?.includes(e.Date.slice(0, 7)),
        ),
      ),
  }));
  return {
    all,
    done,
    inc,
    out,
    net: inc - out,
    total: accounts.reduce((t, a) => t + a.total, 0),
    accounts,
  };
}
export function byCategory(es: Entry[]) {
  const dict = new Map<string, number>();
  es.filter((e) => e.Amount < 0).forEach((e) =>
    dict.set(e.Category, (dict.get(e.Category) || 0) - e.Amount),
  );
  return Array.from(dict, ([name, value]) => ({ name, value })).sort(
    (a, b) => b.value - a.value,
  );
}
export const distance = (a: string, b: string) =>
  (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5, 7) - +a.slice(5, 7);
export function plan(g: Goal) {
  return Math.ceil(
    Math.max(0, g.Target - g.Saved) /
      Math.max(1, distance(current, g.Date) + 1),
  );
}
export function demo(): Book {
  const b: Book = {
    Name: "Gabriela Alves",
    Photo: "",
    Accounts: [
      { ID: "a", Name: "Conta corrente", Balance: 125000 },
      { ID: "b", Name: "Reserva", Balance: 360000 },
    ],
    Cards: [
      {
        ID: "c",
        Name: "Cartão principal",
        Account: "a",
        Limit: 650000,
        Close: 4,
        Due: 12,
      },
    ],
    Goals: [
      {
        ID: "g",
        Name: "Viagem de férias",
        Target: 1200000,
        Saved: 780000,
        Date: onDay(month(current, 6), 20),
      },
      {
        ID: "h",
        Name: "Reserva de emergência",
        Target: 2500000,
        Saved: 1050000,
        Date: onDay(month(current, 12), 10),
      },
    ],
    Budgets: [],
    Entries: [],
  };
  const names = [
    "Aluguel",
    "Supermercado",
    "Transporte urbano",
    "Cinema e cultura",
    "Farmácia",
    "Curso de idiomas",
    "Livraria",
    "Internet",
    "Salário mensal",
    "Projeto de design",
    "Café da tarde",
  ];
  for (let i = -23; i <= 0; i++) {
    const m = month(current, i);
    const values = [
      -210000, -98540, -58200, -43800, -26800, -21000, -15900, -9900, 720000,
      135000, -6750,
    ];
    values.forEach((v, j) => {
      const n = i
        ? Math.round(
            v *
              (v < 0 ? 1 + Math.sin(j + i) * 0.25 : 0.73 + Math.cos(i) * 0.18),
          )
        : v;
      b.Entries.push({
        ID: uid(),
        Name: names[j],
        Account: "a",
        Category: j === 10 ? "Alimentação" : cats[j],
        Amount: n,
        Date: onDay(m, [5, 23, 19, 18, 17, 13, 12, 7, 2, 21, 24][j]),
        Card: j === 6 ? "c" : "",
        Paid: true,
        Repeat: false,
        Skip: [],
      });
    });
  }
  for (const [i, v] of [240000, 140000, 65000, 40000].entries())
    b.Budgets.push({ Category: cats[i], Limit: v, Month: current });
  for (const [j, name] of ["Energia elétrica", "Academia"].entries())
    b.Entries.push({
      ID: uid(),
      Name: name,
      Account: "a",
      Category: j ? "Saúde" : "Moradia",
      Date: onDay(current, 28 + j),
      Amount: j ? -12000 : -19890,
      Card: "",
      Paid: false,
      Repeat: true,
      Skip: [],
    });
  return b;
}
