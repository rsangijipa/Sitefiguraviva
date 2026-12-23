import { byNewest, listMonths, postDay, selectPosts } from "../blog-archive";
import { toDiaryBlock } from "../diary-blocks";
import {
  blockToHtml,
  firstImage,
  hasContent,
  photoFigure,
  summarize,
  videoFigure,
} from "../post-html";

const post = (id: string, date: string, tags: string[] = []) =>
  toDiaryBlock({ id, title: id, content: "<p>x</p>", publishedAt: date, tags });

describe("arquivo do blog", () => {
  const posts = [
    // 1º de janeiro em UTC ainda é 31 de dezembro no Brasil.
    post("virada", "2027-01-01T01:00:00Z", ["poesia"]),
    post("janeiro", "2027-01-20T12:00:00Z"),
    post("dezembro", "2026-12-05T12:00:00Z", ["poesia", "clínica"]),
  ].sort(byNewest);

  it("ordena do mais novo para o mais antigo e agrupa pelo mês no Brasil", () => {
    expect(posts.map((item) => item.id)).toEqual([
      "janeiro",
      "virada",
      "dezembro",
    ]);
    expect(postDay("2027-01-01T01:00:00Z")).toBe("2026-12-31");
    expect(listMonths(posts).map(({ month, count }) => [month, count])).toEqual(
      [
        ["2027-01", 1],
        ["2026-12", 2],
      ],
    );
  });

  it("filtra e limita a página pedida ao que existe", () => {
    expect(selectPosts(posts, { tag: "poesia" }).posts).toHaveLength(2);
    expect(selectPosts(posts, { month: "2027-01" }).posts).toHaveLength(1);
    const many = Array.from({ length: 12 }, (_, i) =>
      post(String(i), "2027-01-20T12:00:00Z"),
    );
    expect(selectPosts(many, { page: "99" })).toMatchObject({
      page: 3,
      pages: 3,
    });
    expect(selectPosts(many, { page: "-1" }).page).toBe(1);
  });
});

describe("conteúdo da postagem", () => {
  it("escapa texto em atributos e reconhece conteúdo só de imagem", () => {
    const figure = photoFigure("https://x.co/a.jpg?a=1&b=2", '"><script>');
    expect(figure).not.toContain("<script>");
    expect(firstImage(figure)).toBe("https://x.co/a.jpg?a=1&b=2");
    expect(hasContent(figure)).toBe(true);
    expect(hasContent("<p>&nbsp;<br></p>")).toBe(false);
  });

  it("não repete a capa que já está no texto", () => {
    const content = `<p>oi</p>${photoFigure("https://x.co/a.jpg")}`;
    const html = blockToHtml(
      toDiaryBlock({
        id: "1",
        title: "t",
        content,
        image: "https://x.co/a.jpg",
      }),
    );
    expect(html.match(/<img/g)).toHaveLength(1);
  });

  it("mostra vídeos do formato antigo e corta o resumo entre palavras", () => {
    const html = blockToHtml(
      toDiaryBlock({
        id: "1",
        title: "t",
        post_format: "video",
        youtube_url: "https://youtu.be/dQw4w9WgXcQ",
        excerpt: "a < b",
      }),
    );
    expect(html).toContain(videoFigure("dQw4w9WgXcQ"));
    expect(html).toContain("a &lt; b");
    expect(summarize("<p>uma frase comprida</p>", 12)).toBe("uma frase…");
  });
});
