import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { useState } from "react";
import {
  stats,
  month,
  label,
  money,
  byCategory,
  color,
  type Book,
  type Entry,
} from "../lib/finance";
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Eye,
  EyeOff,
  TrendingUp,
} from "lucide-react";
export function Metrics({
  b,
  m,
  hidden,
  toggle,
}: {
  b: Book;
  m: string;
  hidden: boolean;
  toggle: () => void;
}) {
  const now = stats(b, m),
    last = stats(b, month(m, -1));
  return (
    <div className="metrics">
      {(["total", "inc", "out"] as const).map((k, i) => {
        const diff = last[k]
          ? Math.round(((now[k] - last[k]) / Math.abs(last[k])) * 1000) / 10
          : 0;
        const Icon = [Wallet, ArrowUpRight, ArrowDownRight][i];
        const values = Array.from(
          { length: 10 },
          (_, j) => stats(b, month(m, j - 9))[k],
        );
        const max = Math.max(...values),
          min = Math.min(...values);
        return (
          <section key={k} className={"metric m" + i}>
            {!i && (
              <svg
                className="waves"
                viewBox="0 0 360 180"
                preserveAspectRatio="none"
              >
                {Array.from({ length: 30 }, (_, j) => (
                  <path
                    key={j}
                    d={
                      "M " +
                      (110 + j * 5) +
                      " 194 Q 240 " +
                      (160 - j * 5) +
                      " 390 " +
                      (102 - j * 5)
                    }
                    fill="none"
                    stroke="currentColor"
                  />
                ))}
              </svg>
            )}
            <div className="flex items-center gap-3">
              <span className="chip">
                <Icon size={19} />
              </span>
              {["Saldo total", "Receitas", "Despesas"][i]}
              {!i && (
                <button aria-label="Alternar valores" onClick={toggle}>
                  {hidden ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              )}
            </div>
            <strong>{hidden ? "••••••" : money(now[k])}</strong>
            <div className="flex items-center gap-2">
              <span
                className={"delta " + (diff >= 0 !== (i === 2) ? "up" : "down")}
              >
                {diff >= 0 ? "↗︎" : "↘︎"}{" "}
                {hidden
                  ? "—"
                  : last[k]
                    ? Math.abs(diff).toLocaleString("pt-BR") + "%"
                    : "—"}
              </span>
              <small>vs. mês anterior</small>
            </div>
            {i > 0 && !hidden && (
              <svg className="spark" viewBox="0 0 100 40">
                <defs>
                  <linearGradient id={k} x1="0" x2="0" y1="0" y2="1">
                    <stop stopColor="currentColor" stopOpacity=".25" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 1].map((j) => {
                  const path = values
                    .map(
                      (v, n) =>
                        (n ? "L" : "M") +
                        n * 11 +
                        " " +
                        (34 - (30 * (v - min)) / (max - min || 1)),
                    )
                    .join(" ");
                  return (
                    <path
                      key={j}
                      d={path + (j ? "" : "L99 40 L0 40 Z")}
                      strokeLinejoin="round"
                      stroke={j ? "currentColor" : "none"}
                      strokeWidth="2.2"
                      fill={j ? "none" : "url(#" + k + ")"}
                    />
                  );
                })}
              </svg>
            )}
          </section>
        );
      })}
    </div>
  );
}
export function History({
  b,
  m,
  annual = false,
}: {
  b: Book;
  m: string;
  annual?: boolean;
}) {
  const [range, setRange] = useState(6),
    [compare, setCompare] = useState(annual);
  const values = Array.from({ length: annual ? 12 : range }, (_, j) => {
    const date = annual
      ? month(m.slice(0, 4) + "-01", j)
      : month(m, j - range + 1);
    const s = stats(b, date);
    return {
      name: label(date, true),
      Saldo: s.total,
      Receitas: s.inc,
      Despesas: s.out,
    };
  });
  const axes = [
    <CartesianGrid
      key="grid"
      vertical={false}
      stroke="var(--line)"
      strokeDasharray="4 4"
    />,
    <XAxis
      key="x"
      dataKey="name"
      axisLine={false}
      tickLine={false}
      dy={8}
      fontSize={11}
      stroke="var(--muted)"
    />,
    <YAxis
      domain={compare ? [0, "auto"] : ["auto", "auto"]}
      key="y"
      axisLine={false}
      tickLine={false}
      width={64}
      fontSize={11}
      stroke="var(--muted)"
      tickFormatter={(v) =>
        "R$ " +
        (Math.abs(v) >= 100000
          ? +(v / 100000).toFixed(1) + "k"
          : Math.round(v / 100))
      }
    />,
    <Tooltip
      key="tip"
      formatter={(v) => money(Number(v))}
      contentStyle={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 12,
      }}
      cursor={{ fill: "var(--soft)" }}
    />,
  ];
  return (
    <section className="panel">
      <div className="row">
        <h2>{compare ? "Receitas e despesas" : "Evolução do saldo"}</h2>
        {!annual && (
          <select
            aria-label="Período do gráfico"
            className="mini"
            value={range}
            onChange={(e) => setRange(+e.target.value)}
          >
            {[3, 6, 12].map((n) => (
              <option key={n} value={n}>
                {n} meses
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="tabs">
        <button
          className={!compare ? "chosen" : ""}
          onClick={() => setCompare(false)}
        >
          <TrendingUp size={15} />
          Saldo
        </button>
        <button
          className={compare ? "chosen" : ""}
          onClick={() => setCompare(true)}
        >
          Entradas e saídas
        </button>
      </div>
      <div style={{ height: 219 }}>
        <ResponsiveContainer>
          {compare ? (
            <BarChart data={values} margin={{ top: 10, bottom: 10, right: 12 }}>
              {axes}
              <Bar dataKey="Receitas" fill="#0aa383" radius={[5, 5, 0, 0]} />
              <Bar dataKey="Despesas" fill="#f08068" radius={[5, 5, 0, 0]} />
            </BarChart>
          ) : (
            <AreaChart
              data={values}
              margin={{ top: 10, bottom: 10, right: 15 }}
            >
              <defs>
                <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#00ad85" stopOpacity={0.29} />
                  <stop offset="1" stopColor="#00ad85" stopOpacity={0.015} />
                </linearGradient>
              </defs>
              {axes}
              <Area
                dataKey="Saldo"
                stroke="#009877"
                type="monotone"
                strokeWidth={3}
                fill="url(#area)"
                dot={{ r: 4, strokeWidth: 2, fill: "var(--panel)" }}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
export function Donut({ done }: { done: Entry[] }) {
  const groups = byCategory(done),
    total = groups.reduce((s, e) => s + e.value, 0),
    [full, set] = useState(false);
  const list =
    full || groups.length <= 5
      ? groups
      : [
          ...groups.slice(0, 4),
          {
            name: "Demais",
            value: groups.slice(4).reduce((s, e) => s + e.value, 0),
          },
        ];
  return (
    <section className="panel">
      <div className="row">
        <h2>Gastos por categoria</h2>
        {groups.length > 5 && (
          <button className="link" onClick={() => set(!full)}>
            {full ? "Resumir" : "Ver todas"}
          </button>
        )}
      </div>
      {!total ? (
        <p className="empty">Sem despesas pagas neste mês.</p>
      ) : (
        <>
          <div className="donut">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={list}
                  dataKey="value"
                  innerRadius={58}
                  outerRadius={74}
                  startAngle={90}
                  endAngle={-270}
                  cornerRadius={4}
                  paddingAngle={2}
                  stroke="none"
                >
                  {list.map((x) => (
                    <Cell key={x.name} fill={color(x.name)} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div>
              <small>Total gasto</small>
              <b>{money(total)}</b>
            </div>
          </div>
          {list.map((x) => (
            <div className="legend" key={x.name}>
              <i style={{ background: color(x.name) }} />
              {x.name}
              <b>{money(x.value)}</b>
              <small>{Math.round((x.value / total) * 100)}%</small>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
