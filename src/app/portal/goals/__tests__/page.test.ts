import GoalsPage from "../page";

const redirect = jest.fn();
jest.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirect(...args),
}));

it("keeps unfinished goals out of the student portal", () => {
  GoalsPage();
  expect(redirect).toHaveBeenCalledWith("/portal");
});
