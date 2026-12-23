import { hiddenEadRedirect } from "../ead";

describe("rotas com o EAD oculto", () => {
  it.each([
    ["/portal", "/"],
    ["/portal/courses/1", "/"],
    ["/signup", "/formacoes"],
    ["/auth/signup", "/formacoes"],
    ["/admin/assessments/submissions", "/admin"],
    ["/admin/enrollments", "/admin"],
    ["/admin/courses/abc/builder", "/admin"],
  ])("%s leva a %s", (path, destination) => {
    expect(hiddenEadRedirect(path)).toBe(destination);
  });

  it.each([
    "/",
    "/portalegre",
    "/auth",
    "/admin",
    "/admin/courses/abc",
    "/admin/courses/new",
    "/admin/inscricoes",
    "/admin/users",
    "/inscricao/abc",
  ])("%s continua acessível", (path) => {
    expect(hiddenEadRedirect(path)).toBeNull();
  });

  it("não oferece cadastro, mas mantém o acesso administrativo", () => {
    expect(hiddenEadRedirect("/auth", new URLSearchParams("mode=signup"))).toBe(
      "/formacoes",
    );
    expect(
      hiddenEadRedirect("/auth", new URLSearchParams("next=/admin")),
    ).toBeNull();
  });
});

describe("menu do painel com a chave desligada", () => {
  it("não lista nenhuma tela do EAD", () => {
    const previous = process.env.NEXT_PUBLIC_EAD_ENABLED;
    process.env.NEXT_PUBLIC_EAD_ENABLED = "";
    jest.isolateModules(() => {
      const { ADMIN_NAVIGATION_GROUPS } = require("../admin-navigation");
      const { isEadAdminPath } = require("../ead");
      const items = ADMIN_NAVIGATION_GROUPS.flatMap(
        (group: { items: { path: string }[] }) => group.items,
      );
      expect(items.length).toBeGreaterThan(8);
      expect(
        items.filter((item: { path: string }) => isEadAdminPath(item.path)),
      ).toEqual([]);
    });
    process.env.NEXT_PUBLIC_EAD_ENABLED = previous;
  });
});
