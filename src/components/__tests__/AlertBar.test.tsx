import { fireEvent, render, screen } from "@testing-library/react";
import { UIProvider, useUI } from "@/context/UIContext";
import AlertBar from "../AlertBar";

function Trigger() {
  const { showAlert } = useUI();
  return (
    <button onClick={() => showAlert("Aviso institucional")}>Avisar</button>
  );
}

it("shows a global alert when UIProvider is mounted", () => {
  render(
    <UIProvider>
      <Trigger />
      <AlertBar />
    </UIProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Avisar" }));
  expect(screen.getByText("Aviso institucional")).toBeInTheDocument();
});
