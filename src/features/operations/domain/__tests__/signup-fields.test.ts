import {
  collectAnswers,
  signupFieldsSchema,
  type SignupField,
} from "../signup-fields";

const field = (over: Partial<SignupField>): SignupField => ({
  id: "q1",
  type: "text",
  label: "CPF",
  help: "",
  required: true,
  options: [],
  allowOther: false,
  ...over,
});

it("exige pergunta obrigatória e guarda rótulo com resposta", () => {
  expect(collectAnswers([field({})], {}).errors).toHaveProperty("q1");
  expect(collectAnswers([field({})], { q1: " 123 " })).toEqual({
    answers: [{ label: "CPF", value: "123" }],
    errors: {},
  });
  expect(collectAnswers([field({ required: false })], {}).answers).toEqual([]);
});

it("só aceita opções da lista, salvo quando há Outro", () => {
  const multi = field({ type: "multiple", options: ["A", "B"] });
  expect(collectAnswers([multi], { q1: ["A", "B"] }).answers[0].value).toBe(
    "A; B",
  );
  expect(collectAnswers([multi], { q1: ["Z"] }).errors).toHaveProperty("q1");
  expect(
    collectAnswers(
      [field({ type: "single", options: ["A"], allowOther: true })],
      { q1: "Z" },
    ).answers[0].value,
  ).toBe("Z");
});

it("aviso obrigatório precisa ser confirmado", () => {
  const notice = field({ type: "notice" });
  expect(collectAnswers([notice], {}).errors).toHaveProperty("q1");
  expect(collectAnswers([notice], { q1: "on" }).answers[0].value).toBe(
    "Ciente",
  );
});

it("recusa escolha sem opções e id repetido", () => {
  expect(
    signupFieldsSchema.safeParse([field({ type: "single" })]).success,
  ).toBe(false);
  expect(signupFieldsSchema.safeParse([field({}), field({})]).success).toBe(
    false,
  );
  expect(signupFieldsSchema.safeParse([field({})]).success).toBe(true);
});
