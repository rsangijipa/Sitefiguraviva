import { render, screen } from "@testing-library/react";
import AdminDropOffDashboard from "../AdminDropOffDashboard";

const emptyKpis = {
  totalUsers: 0,
  accessGranted: 0,
  totalCourses: 0,
  libraryDocs: 0,
  totalAuditLogs: 0,
  pendingEnrollmentCount: 0,
  publishedCourses: 0,
  draftCourses: 0,
  newUsers30Days: 0,
  submissionsToGrade: 0,
  recentUsers: [],
  pendingEnrollments: [],
};

describe("AdminDropOffDashboard", () => {
  it("shows an honest empty state instead of invented retention numbers", () => {
    render(<AdminDropOffDashboard kpis={emptyKpis} />);

    expect(
      screen.getByText(/Ainda não há série de retenção\. Os indicadores/i),
    ).toBeInTheDocument();
    expect(screen.queryByText("1,284")).not.toBeInTheDocument();
    expect(screen.queryByText("Teoria das Cores")).not.toBeInTheDocument();
  });

  it("renders KPI counts from the admin dashboard payload", () => {
    render(
      <AdminDropOffDashboard
        kpis={{ ...emptyKpis, totalUsers: 12, accessGranted: 4 }}
      />,
    );

    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("Pessoas cadastradas")).toBeInTheDocument();
  });
});
