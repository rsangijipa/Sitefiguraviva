import OnboardingPage from "../page";

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

it("keeps marketplace onboarding unreachable while the flag is off", () => {
  expect(() => OnboardingPage()).toThrow("NEXT_NOT_FOUND");
});
