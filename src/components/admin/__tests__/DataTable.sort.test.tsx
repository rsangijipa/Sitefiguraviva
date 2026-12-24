import { fireEvent, render, screen } from "@testing-library/react";
import { DataTable } from "../DataTable";

it("asks the server to sort when the table is paginated remotely", () => {
  const onSortChange = jest.fn();
  render(
    <DataTable
      data={[{ id: "1", status: "submitted" }]}
      columns={[{ key: "status", label: "Status", sortable: true }]}
      manualPagination
      onSortChange={onSortChange}
    />,
  );
  fireEvent.click(screen.getByText("Status"));
  expect(onSortChange).toHaveBeenCalledWith("status", "asc");
});
