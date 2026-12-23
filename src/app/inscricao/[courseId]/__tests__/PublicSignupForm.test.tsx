import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PublicSignupForm from "../PublicSignupForm";
import { submitPublicSignup } from "@/app/actions/public-signup";

jest.mock("@/app/actions/public-signup", () => ({
  submitPublicSignup: jest.fn(),
}));
const submit = submitPublicSignup as jest.Mock;

describe("PublicSignupForm", () => {
  beforeEach(() => submit.mockReset());

  it("começa sem consentimento marcado e não pede senha", () => {
    const { container } = render(
      <PublicSignupForm courseId="c" courseTitle="Formação" />,
    );
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(container.querySelector('input[type="password"]')).toBeNull();
  });

  it("mostra o erro no campo e preserva o que foi digitado", async () => {
    submit.mockResolvedValue({
      success: false,
      error: "Confira os campos destacados.",
      fields: { phone: "Informe o WhatsApp com DDD." },
    });
    render(<PublicSignupForm courseId="c" courseTitle="Formação" />);
    const name = screen.getByLabelText("Nome completo");
    fireEvent.change(name, { target: { value: "Ana Souza" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar inscrição" }));
    expect(
      await screen.findByText("Informe o WhatsApp com DDD."),
    ).toBeInTheDocument();
    expect(name).toHaveValue("Ana Souza");
    expect(screen.getByLabelText("WhatsApp com DDD")).toHaveFocus();
  });

  it("confirma o recebimento", async () => {
    submit.mockResolvedValue({ success: true });
    render(<PublicSignupForm courseId="c" courseTitle="Formação" />);
    fireEvent.click(screen.getByRole("button", { name: "Enviar inscrição" }));
    await waitFor(() =>
      expect(screen.getByText("Inscrição recebida")).toBeInTheDocument(),
    );
  });
});
