import { render, screen } from "@testing-library/react";
import CancelPage from "../page";

it("talks about enrollment and Pix instead of a subscription", async () => {
  render(
    await CancelPage({ params: Promise.resolve({ courseId: "curso-1" }) }),
  );
  expect(screen.getByRole("heading")).toHaveTextContent(
    "Inscrição não concluída",
  );
  expect(screen.getByText(/pagamento Pix/i)).toBeInTheDocument();
  expect(screen.queryByText(/assinatura/i)).not.toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Voltar à inscrição" }),
  ).toHaveAttribute("href", "/inscricao/curso-1");
});
