import { render, screen } from "@testing-library/react";
import Footer from "../Footer";

it("leva do rodapé à tela de login administrativo, ao lado de Traçar Rota", () => {
  render(<Footer />);
  const admin = screen.getByRole("link", { name: "Painel administrativo" });
  expect(admin).toHaveAttribute("href", "/auth?next=/admin");
  expect(admin.previousElementSibling).toHaveTextContent("Traçar Rota");
});
