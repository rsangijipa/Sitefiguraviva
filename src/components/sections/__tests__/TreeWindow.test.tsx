import { fireEvent, render, screen } from "@testing-library/react";
import { TreeWindow } from "../TreeWindow";

describe("TreeWindow", () => {
  it("abre a árvore numa janela e fecha pelo botão", () => {
    render(<TreeWindow />);
    expect(screen.queryByTitle("Árvore Figura Viva")).not.toBeInTheDocument();

    const open = screen.getByRole("button", { name: /expandir experiencia/i });
    open.focus();
    fireEvent.click(open);
    expect(screen.getByTitle("Árvore Figura Viva")).toHaveAttribute(
      "src",
      "/ambientes-html/arvore-figura-viva.html",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Fechar", hidden: true }),
    );
    expect(screen.queryByTitle("Árvore Figura Viva")).not.toBeInTheDocument();
    expect(open).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });
});
