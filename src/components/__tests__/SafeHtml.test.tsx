import { render, waitFor } from "@testing-library/react";
import { SafeHtml, sanitizeHtml } from "../SafeHtml";

it("keeps editorial markup and strips script, handlers and javascript urls", () => {
  const html = sanitizeHtml(
    '<h2>Tema</h2><p>Texto <strong>importante</strong></p><script>alert(1)</script><img src="https://example.com/photo.png" onerror="alert(1)"><a href="javascript:alert(1)" target="_blank">link</a>',
  );
  expect(html).toContain("<h2>Tema</h2>");
  expect(html).toContain("<strong>importante</strong>");
  expect(html).not.toMatch(/<script|onerror|javascript:/i);
  expect(html).toContain('rel="noopener noreferrer nofollow ugc"');
});

it("renders sanitized html after mount", async () => {
  const { container } = render(
    <SafeHtml html={'<p>Aula</p><img src=x onerror="alert(1)">'} />,
  );
  await waitFor(() => {
    expect(container.innerHTML).toContain("<p>Aula</p>");
  });
  expect(container.innerHTML).not.toMatch(/onerror/i);
});
