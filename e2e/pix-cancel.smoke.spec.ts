import { test, expect } from "@playwright/test";

test("canceled enrollment page talks about Pix, not a subscription", async ({
  page,
}) => {
  const response = await page.goto("/inscricao/curso-fixture/cancelado");
  expect(response?.ok()).toBeTruthy();
  await page.getByRole("button", { name: "Recusar", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Inscrição não concluída",
  );
  await expect(page.getByText(/pagamento Pix/i)).toBeVisible();
  await expect(page.getByText(/assinatura/i)).toHaveCount(0);
});
