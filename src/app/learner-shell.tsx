import { DashboardShell } from "./dashboard/dashboard-shell";
import { DashboardThemeBootstrap } from "./dashboard/dashboard-theme-bootstrap";

export function LearnerShell({
  children,
  active,
}: {
  children: React.ReactNode;
  active: "dashboard" | "practice" | "mock-exams" | "games";
}) {
  return (
    <DashboardShell
      active={active}
      brandAccessibleName="RAD Recall dashboard"
      themeBootstrap={<DashboardThemeBootstrap />}
    >
      {children}
    </DashboardShell>
  );
}

export function PageEyebrow({ children }: { children: React.ReactNode }) {
  return <p className="page-eyebrow">{children}</p>;
}

export function ArrowMark() {
  return <span aria-hidden="true">↗</span>;
}
