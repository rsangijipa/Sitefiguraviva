jest.mock("@/lib/siteSettings", () => ({
  ...jest.requireActual("@/lib/siteSettings"),
  getSiteSettings: jest.fn(),
}));
jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({ addToast: jest.fn() }),
}));
jest.mock("@/app/actions/siteSettings", () => ({
  updateSiteSettings: jest.fn(),
}));
jest.mock("@/services/uploadService", () => ({ uploadFiles: jest.fn() }));
jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ updateProfile: jest.fn() }),
}));
jest.mock("@/app/actions/admin/profile", () => ({
  getMyProfile: jest.fn().mockResolvedValue({
    name: "Lilian",
    phone: "",
    photo: "",
    email: "a@b.c",
  }),
  updateMyProfile: jest.fn(),
}));
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SettingsPage from "../page";
import {
  DEFAULT_HOME,
  getSiteSettings,
  DEFAULT_FOUNDER,
} from "@/lib/siteSettings";
import { updateSiteSettings } from "@/app/actions/siteSettings";
beforeEach(() => {
  jest.clearAllMocks();
  jest
    .mocked(updateSiteSettings)
    .mockResolvedValue({ success: true, updatedAt: "now" });
});
it("loads saved content even when another component populated the cache with defaults", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(["siteSettings", "home"], DEFAULT_HOME);
  jest
    .mocked(getSiteSettings)
    .mockResolvedValue({ ...DEFAULT_HOME, heroTitle: "Título salvo no banco" });
  render(
    <QueryClientProvider client={client}>
      <SettingsPage />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Textos" }));
  await waitFor(() =>
    expect(screen.getByLabelText("Título de abertura")).toHaveValue(
      "Título salvo no banco",
    ),
  );
  fireEvent.change(screen.getByLabelText("Título de abertura"), {
    target: { value: "Título editado" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Salvar página inicial" }),
  );
  await waitFor(() =>
    expect(updateSiteSettings).toHaveBeenCalledWith(
      "home",
      expect.objectContaining({ heroTitle: "Título editado" }),
    ),
  );
  expect(
    screen.queryByRole("button", { name: "Equipe" }),
  ).not.toBeInTheDocument();
});
it("keeps unsaved homepage edits when switching to another tab", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  jest
    .mocked(getSiteSettings)
    .mockImplementation(
      async (key) =>
        (key === "founder" ? DEFAULT_FOUNDER : DEFAULT_HOME) as any,
    );
  render(
    <QueryClientProvider client={client}>
      <SettingsPage />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Textos" }));
  await screen.findByLabelText("Título de abertura");
  fireEvent.change(screen.getByLabelText("Título de abertura"), {
    target: { value: "Meu rascunho" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Perfil" }));
  await screen.findByLabelText("Nome");
  fireEvent.click(screen.getByRole("button", { name: "Textos" }));
  await waitFor(() =>
    expect(screen.getByLabelText("Título de abertura")).toHaveValue(
      "Meu rascunho",
    ),
  );
});
