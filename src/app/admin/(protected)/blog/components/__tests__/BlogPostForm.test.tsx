import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { saveBlogPostAction } from "@/app/actions/blog";
import { insertFigure, serializeEditor } from "../editor-html";
import { BlogPostForm } from "../BlogPostForm";

jest.mock("@/app/actions/blog", () => ({ saveBlogPostAction: jest.fn() }));
jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({ addToast: jest.fn() }),
}));
jest.mock("@/components/admin/FileUpload", () => () => null);
jest.mock("@/infrastructure/supabase/storage.client", () => ({
  uploadAdminAsset: jest.fn(),
}));
const save = jest.mocked(saveBlogPostAction);

const write = (html: string) => {
  const editor = screen.getByRole("textbox", { name: "Texto da postagem" });
  editor.innerHTML = html;
  fireEvent.input(editor);
};
const setup = (post?: unknown) =>
  render(
    <BlogPostForm
      post={post}
      onSuccess={jest.fn()}
      onCancel={jest.fn()}
      onDirty={jest.fn()}
    />,
  );

beforeEach(() => save.mockReset().mockResolvedValue({ success: true }));

it("pré-visualiza sem salvar e volta com o texto intacto", () => {
  setup();
  fireEvent.change(screen.getByLabelText("Título"), {
    target: { value: "Meu diário" },
  });
  write('<p><font color="#b3261e">Vermelho</font></p>');
  fireEvent.click(screen.getByRole("button", { name: "Pré-visualizar" }));
  const preview = screen.getByRole("region", { name: "Pré-visualização" });
  expect(preview).toHaveTextContent("Meu diário");
  expect(preview.querySelector("font")).toHaveAttribute("color", "#b3261e");
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Voltar a editar" }));
  expect(
    screen.getByRole("textbox", { name: "Texto da postagem" }),
  ).toHaveTextContent("Vermelho");
});

it("salva texto, capa e marcadores, sem código perigoso", async () => {
  setup();
  fireEvent.change(screen.getByLabelText("Título"), {
    target: { value: "Encontro" },
  });
  fireEvent.change(screen.getByLabelText("Marcadores"), {
    target: { value: "poesia, clínica, poesia" },
  });
  write(
    '<p onclick="x()">Oi</p><figure class="fv-foto"><img src="https://x.co/a.jpg"></figure>',
  );
  fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
  await waitFor(() => expect(save).toHaveBeenCalled());
  expect(save.mock.calls[0][0]).toBeNull();
  const sent = save.mock.calls[0][1] as Record<string, unknown>;
  expect(sent).toMatchObject({
    image: "https://x.co/a.jpg",
    tags: ["poesia", "clínica"],
    published_on: undefined,
  });
  expect(sent.content).not.toContain("onclick");
});

it("não publica uma postagem vazia", () => {
  setup();
  fireEvent.change(screen.getByLabelText("Título"), {
    target: { value: "Vazia" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
  expect(save).not.toHaveBeenCalled();
});

it("limpa as marcas do editor ao guardar", () => {
  const root = document.createElement("div");
  root.innerHTML = '<p style="text-align: center; color: red">a</p>';
  insertFigure(root, "<figure><img src='https://x.co/a.jpg'></figure>", null);
  root.querySelector("figure")!.setAttribute("data-selected", "true");
  expect(serializeEditor(root)).toBe(
    '<p align="center">a</p><figure><img src="https://x.co/a.jpg"></figure>',
  );
});
