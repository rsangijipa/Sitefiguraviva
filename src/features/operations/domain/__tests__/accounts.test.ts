import { buildAccounts } from "../accounts";
import type { Charge, Signup } from "../types";

const TODAY = "2027-02-15";
const charge = (over: Partial<Charge>): Charge => ({
  id: "c",
  signupId: "s1",
  payerName: "Ana",
  payerPhone: "+5569999998888",
  description: "Formação",
  installmentNumber: 1,
  installmentCount: 2,
  amountCents: 10000,
  dueDate: "2027-03-10",
  status: "pendente",
  paidOn: null,
  paymentMethod: null,
  ...over,
});
const signup = (over: Partial<Signup> = {}): Signup => ({
  id: "s1",
  courseId: "curso",
  courseTitle: "Formação",
  fullName: "Ana",
  phone: "+5569999998888",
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
const paid = { status: "paga", paidOn: "2027-01-10" } as const;

it("soma o que foi pago e aponta atraso, sem contar parcelas canceladas", () => {
  const [account] = buildAccounts(
    [signup()],
    [
      charge({ id: "b", installmentNumber: 2, dueDate: "2027-02-10" }),
      charge({ id: "a", dueDate: "2027-01-10", ...paid }),
      charge({ id: "x", status: "cancelada" }),
    ],
    TODAY,
  );
  expect(account).toMatchObject({
    situation: "atrasado",
    paidCount: 1,
    paidCents: 10000,
    totalCents: 20000,
    overdueCents: 10000,
  });
  expect(account.charges.map((item) => item.id)).toEqual(["a", "b"]);
});

it.each([
  [[charge({})], "em_dia"],
  [[charge(paid)], "quitado"],
  [[], "sem_parcelas"],
  // Vence hoje: ainda não é atraso.
  [[charge({ dueDate: TODAY })], "em_dia"],
])("classifica a situação", (charges, situation) => {
  expect(buildAccounts([signup()], charges, TODAY)[0].situation).toBe(
    situation,
  );
});

it("deixa de fora inscrições não confirmadas e mantém canceladas que pagaram", () => {
  const accounts = buildAccounts(
    [
      signup({ id: "nova", status: "nova" }),
      signup({ id: "desistiu", status: "cancelada" }),
      signup({ id: "s1", status: "cancelada" }),
    ],
    [charge(paid)],
    TODAY,
  );
  expect(accounts.map((item) => [item.key, item.situation])).toEqual([
    ["s1", "cancelado"],
  ]);
});

it("agrupa parcelas avulsas da mesma cobrança e separa pessoas", () => {
  const avulsa = { signupId: null, description: "Supervisão" };
  const accounts = buildAccounts(
    [],
    [
      charge({ ...avulsa, id: "1" }),
      charge({ ...avulsa, id: "2", installmentNumber: 2 }),
      charge({ ...avulsa, id: "3", payerName: "Bia" }),
    ],
    TODAY,
  );
  expect(accounts.map((item) => [item.name, item.charges.length])).toEqual([
    ["Ana", 2],
    ["Bia", 1],
  ]);
});
