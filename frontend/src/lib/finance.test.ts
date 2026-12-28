import { describe, it, expect } from "vitest";
import {
  invoice,
  cents,
  demo,
  stats,
  month,
  current,
  entries,
  detach,
  onDay,
  plan,
} from "./finance";
import { readTransactions } from "./files";
describe("Contabilidade", () => {
  it("interpreta centavos e recusa frações", () => {
    expect(cents("1.234,56")).toBe(123456);
    expect(cents("-1,01")).toBe(-101);
    expect(() => cents("0.001")).toThrow();
  });
  it("fecha em dezembro e vence em janeiro", () => {
    const c = {
      ID: "1",
      Account: "a",
      Name: "C",
      Limit: 1000,
      Close: 25,
      Due: 5,
    };
    expect(invoice("2026-12-25", c)).toBe("2027-01-05");
    expect(invoice("2026-12-26", c)).toBe("2027-02-05");
    expect(invoice("2026-12-26", c, 1)).toBe("2027-03-05");
  });
  it("respeita o ano bissexto", () =>
    expect(onDay("2028-02", 31)).toBe("2028-02-29"));
  it("separa pendências do saldo", () => {
    const b = demo(),
      s = stats(b, current);
    expect(s.net).toBe(364110);
    expect(s.total - stats(b, month(current, -1)).total).toBe(s.net);
  });
  it("individualiza uma ocorrência", () => {
    const b = demo(),
      m = month(current, 1);
    detach(b, entries(b, m)[0]);
    expect(entries(b, m)).toHaveLength(1);
    expect(entries(b, month(m, 1))).toHaveLength(2);
  });
  it("arredonda para cima os aportes", () =>
    expect(
      plan({
        Name: "teste",
        ID: "1",
        Saved: 0,
        Target: 101,
        Date: month(current, 1) + "-01",
      }),
    ).toBe(51));
  it("importa CSV do Plano", () =>
    expect(
      readTransactions(
        "Data;Descrição;Valor\n01/12/2026;Curso;-10,99\n02/12/2026;Bolsa;500,00",
        "a",
      )[0].Amount,
    ).toBe(-1099));
  it("importa OFX SGML", () =>
    expect(
      readTransactions(
        "<OFX><STMTTRN><DTPOSTED>20261128<TRNAMT>-10.55<MEMO>Loja</STMTTRN></OFX>",
        "a",
      )[0].Date,
    ).toBe("2026-11-28"));
});
