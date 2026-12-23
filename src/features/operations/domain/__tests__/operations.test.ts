import {
  addMonths,
  buildInstallments,
  financeCsv,
  parseMoney,
  summarizeMonth,
} from "../finance";
import { buildContactList, renderTemplate, unknownFields } from "../messages";
import type { Charge, Signup } from "../types";
import { formatPhone, toWhatsAppNumber } from "@/lib/whatsapp";
import { readEnrollmentUrl } from "@/features/courses/domain/enrollment-url";

const charge = (over: Partial<Charge> = {}): Charge => ({
  id: "c1",
  signupId: "s1",
  payerName: "Ana Souza",
  payerPhone: "69999998888",
  description: "Formação",
  installmentNumber: 1,
  installmentCount: 2,
  amountCents: 10000,
  dueDate: "2027-01-10",
  status: "pendente",
  paidOn: null,
  paymentMethod: null,
  ...over,
});
const signup = (over: Partial<Signup> = {}): Signup => ({
  id: "s1",
  courseId: "curso",
  courseTitle: "Formação",
  fullName: "Ana Souza",
  phone: "69999998888",
  email: null,
  profession: null,
  city: null,
  message: null,
  status: "confirmada",
  adminNotes: null,
  source: "site",
  createdAt: "2027-01-01T12:00:00Z",
  ...over,
});

describe("telefone para WhatsApp", () => {
  it.each([
    ["(69) 99999-8888", "5569999998888"],
    // DDD 55 (Santa Maria): não pode ser confundido com o código do país.
    ["55 99999-8888", "5555999998888"],
    ["+55 (55) 99999-8888", "5555999998888"],
    ["069 3222-1111", "556932221111"],
    ["+351 912 345 678", "351912345678"],
  ])("%s", (input, expected) => {
    expect(toWhatsAppNumber(input)).toBe(expected);
  });
  it.each(["", "9999", "99999-8888", null])("recusa %s", (input) => {
    expect(toWhatsAppNumber(input)).toBeNull();
  });
  it("formata para leitura", () => {
    expect(formatPhone("5569999998888")).toBe("(69) 99999-8888");
    expect(formatPhone("6932221111")).toBe("(69) 3222-1111");
  });
});

describe("parcelas", () => {
  it("soma exatamente o total e deixa a sobra na primeira", () => {
    const parts = buildInstallments(10000, 3, "2027-01-31");
    expect(parts.map((p) => p.amountCents)).toEqual([3334, 3333, 3333]);
    expect(parts.map((p) => p.dueDate)).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
    ]);
  });
  it("vira o ano", () => {
    expect(addMonths("2026-12-15", 2)).toBe("2027-02-15");
  });
  it.each([
    [0, 1, "2027-01-10"],
    [100, 0, "2027-01-10"],
    [100, 61, "2027-01-10"],
    [2, 3, "2027-01-10"],
    [100, 1, "2027-02-30"],
  ])("recusa %s em %s com vencimento %s", (total, count, date) => {
    expect(() => buildInstallments(total, count, date)).toThrow();
  });
});

describe("resumo do mês", () => {
  it("usa a data do pagamento, mantém atrasos antigos e ignora canceladas", () => {
    const result = summarizeMonth(
      [
        charge({
          id: "a",
          status: "paga",
          paidOn: "2027-01-05",
          dueDate: "2026-12-10",
        }),
        charge({
          id: "b",
          status: "paga",
          paidOn: "2026-12-30",
          dueDate: "2027-01-10",
        }),
        charge({ id: "c", dueDate: "2026-11-10", amountCents: 700 }),
        charge({ id: "d", dueDate: "2027-01-15", amountCents: 300 }),
        charge({ id: "e", dueDate: "2027-01-20", status: "cancelada" }),
        charge({ id: "f", dueDate: "2027-02-15" }),
      ],
      [
        {
          id: "x",
          description: "Sala",
          category: "Outros",
          amountCents: 4000,
          spentOn: "2027-01-03",
        },
      ],
      "2027-01",
      "2027-01-15",
    );
    expect(result).toEqual({
      receivedCents: 10000,
      toReceiveCents: 300,
      overdueCents: 700,
      overdueCount: 1,
      expensesCents: 4000,
      balanceCents: 6000,
    });
  });
});

describe("CSV", () => {
  it("neutraliza fórmulas e escapa aspas vindas do formulário público", () => {
    const csv = financeCsv(
      [charge({ payerName: '=HYPERLINK("http://x")' })],
      [],
      "2027-01-01",
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`);
    expect(csv).toContain("100,00");
  });
});

describe("lista de contatos do dia", () => {
  const base = {
    signups: [],
    charges: [],
    sessionsByCourse: {},
    log: [],
    today: "2027-01-10",
  };
  it("sugere boas-vindas uma única vez", () => {
    const signups = [signup({ status: "nova" })];
    expect(buildContactList({ ...base, signups }).map((c) => c.kind)).toEqual([
      "boas_vindas",
    ]);
    expect(
      buildContactList({
        ...base,
        signups,
        log: [{ referenceKey: "boas_vindas:s1", openedOn: "2027-01-09" }],
      }),
    ).toEqual([]);
  });
  it("separa vencimento próximo de atraso e ignora os distantes", () => {
    const list = buildContactList({
      ...base,
      signups: [signup()],
      charges: [
        charge({ id: "hoje", dueDate: "2027-01-10" }),
        charge({ id: "limite", dueDate: "2027-01-13" }),
        charge({ id: "longe", dueDate: "2027-01-14" }),
        charge({ id: "tarde", dueDate: "2027-01-09" }),
        charge({
          id: "pago",
          dueDate: "2027-01-09",
          status: "paga",
          paidOn: "2027-01-09",
        }),
      ],
    });
    expect(list.map((c) => c.referenceKey).sort()).toEqual([
      "atraso:tarde",
      "vencimento:hoje",
      "vencimento:limite",
    ]);
  });
  it("repete a cobrança em atraso só depois de sete dias", () => {
    const input = { ...base, charges: [charge({ dueDate: "2026-12-20" })] };
    const at = (openedOn: string) =>
      buildContactList({
        ...input,
        log: [{ referenceKey: "atraso:c1", openedOn }],
      }).length;
    expect(at("2027-01-04")).toBe(0);
    expect(at("2027-01-03")).toBe(1);
  });
  it("lembra do próximo encontro apenas quem está confirmado", () => {
    const session = {
      id: "1",
      title: "",
      date: "2027-01-12",
      startTime: "19:00",
      endTime: "21:00",
    };
    const list = buildContactList({
      ...base,
      signups: [signup(), signup({ id: "s2", status: "cancelada" })],
      sessionsByCourse: {
        curso: [session, { ...session, id: "2", date: "2027-01-13" }],
      },
    });
    expect(list).toHaveLength(1);
    expect(list[0].values).toMatchObject({
      nome: "Ana",
      data_encontro: "12/01/2027",
      horario: "19:00",
    });
  });
});

describe("modelos", () => {
  it("preenche os campos e aponta os que não existem", () => {
    expect(
      renderTemplate("Olá {nome}, {curso}", { nome: "Ana", curso: "A & B" }),
    ).toBe("Olá Ana, A & B");
    expect(unknownFields("{nome} {valor} {xpto}", "boas_vindas")).toEqual([
      "valor",
      "xpto",
    ]);
  });
});

describe("formulário externo", () => {
  it("só aceita https", () => {
    expect(readEnrollmentUrl({ enrollmentUrl: "https://forms.gle/abc" })).toBe(
      "https://forms.gle/abc",
    );
    for (const enrollmentUrl of ["javascript:alert(1)", "http://x.com", "", 3])
      expect(readEnrollmentUrl({ enrollmentUrl })).toBeUndefined();
  });
});

describe("valor digitado", () => {
  it.each([
    ["1500", 150000],
    ["1500,5", 150050],
    ["1.500", 150000],
    ["R$ 1.500,00", 150000],
    ["12.50", 1250],
    ["0,29", 29],
  ])("%s", (input, expected) => expect(parseMoney(input)).toBe(expected));
  it.each(["", "abc", "1,5,0", "1.50,00", "-5", "1,234"])(
    "recusa %s",
    (input) => expect(parseMoney(input)).toBeNull(),
  );
});
