/** @jest-environment node */
const redirect = jest.fn((path: string) => {
  throw new Error(`REDIRECT:${path}`);
});

jest.mock("next/navigation", () => ({
  redirect: (path: string) => redirect(path),
}));

import BuilderPage from "../page";

it("sends the mock builder route to the real course editor", async () => {
  await expect(
    BuilderPage({ params: Promise.resolve({ id: "curso-1" }) }),
  ).rejects.toThrow("REDIRECT:/admin/courses/curso-1");
});
