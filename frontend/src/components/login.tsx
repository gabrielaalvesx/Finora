import { useState } from "react";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import { demo, type Session } from "../lib/finance";
import { Button } from "./ui";
export function Logo() {
  return (
    <div className="brand">
      <img width="37" height="37" src="/marca.svg" alt="" />
      Finora
    </div>
  );
}
export function Login({ enter }: { enter: (s: Session) => void }) {
  const [mode, set] = useState("login"),
    [err, fail] = useState(""),
    [busy, wait] = useState(false);
  const login = mode === "login",
    reset = mode === "reset";
  return (
    <main className="auth">
      <section>
        <Logo />
        <div>
          <span className="eyebrow">PLANEJAMENTO FINANCEIRO</span>
          <h1>
            Suas finanças,
            <br />
            mês a mês<span>.</span>
          </h1>
          <p>
            Reúna suas contas, acompanhe os gastos e veja quanto falta para
            chegar às suas metas.
          </p>
          <div className="sample">
            <div className="row">
              Saldo total <ArrowUpRight />
            </div>
            <strong>R$ 18.420,50</strong>
            <svg viewBox="0 0 380 95">
              <path
                d="M0 80 C28 80 43 45 69 57 S114 72 142 45 S184 21 213 41 S250 60 280 25 S335 53 380 5"
                stroke="#90ffca"
                strokeWidth="4"
                fill="none"
              />
            </svg>
            <small>Exemplo ilustrativo</small>
          </div>
        </div>
        <small>
          <ShieldCheck size={17} /> Seus dados ficam no servidor local
        </small>
      </section>
      <div>
        <form
          className="stack"
          key={mode}
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            fail("");
            try {
              enter(
                await api(
                  "auth/" + mode,
                  Object.fromEntries(new FormData(e.currentTarget)),
                ),
              );
            } catch (e) {
              fail((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <div>
            <h1>
              {login
                ? "Boas-vindas"
                : reset
                  ? "Recuperar acesso"
                  : "Crie sua conta"}
            </h1>
            <p>
              {login
                ? "Entre para acessar seu painel."
                : reset
                  ? "Use o código salvo no cadastro."
                  : "Comece seu planejamento financeiro."}
            </p>
          </div>
          {!login && !reset && (
            <label>
              Nome
              <input name="Name" required maxLength={60} autoComplete="name" />
            </label>
          )}
          <label>
            E-mail
            <input
              required
              name="Email"
              type="email"
              placeholder="nome@exemplo.com"
              autoComplete="email"
            />
          </label>
          {reset && (
            <label>
              Código de recuperação
              <input name="Code" required />
            </label>
          )}
          <label>
            {reset ? "Nova senha" : "Senha"}
            <input
              name="Password"
              required
              type="password"
              autoComplete={login ? "current-password" : "new-password"}
              minLength={10}
              placeholder="Pelo menos 10 caracteres"
            />
          </label>
          {login && (
            <button
              className="link ml-auto"
              type="button"
              onClick={() => {
                fail("");
                set("reset");
              }}
            >
              Esqueci minha senha
            </button>
          )}
          {err && <p role="alert">{err}</p>}
          <Button disabled={busy}>
            {login ? "Entrar" : reset ? "Redefinir senha" : "Criar conta"}
            <ArrowRight size={18} />
          </Button>
          <button
            type="button"
            className="link"
            onClick={() => {
              fail("");
              set(login ? "register" : "login");
            }}
          >
            {login ? "Criar uma conta" : "Voltar para entrar"}
          </button>
          <hr />
          <Button
            variant="outline"
            type="button"
            onClick={() => enter({ email: "", revision: 0, data: demo() })}
          >
            Experimentar sem cadastro <ArrowUpRight size={17} />
          </Button>
          <small className="text-center">
            Dados fictícios. Nenhuma alteração será salva.
          </small>
        </form>
      </div>
    </main>
  );
}
