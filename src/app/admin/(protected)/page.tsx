import { EAD_ENABLED } from "@/config/ead";
import EadDashboard from "./EadDashboard";
import LaunchDashboard from "./LaunchDashboard";

export default function AdminHomePage() {
  return EAD_ENABLED ? <EadDashboard /> : <LaunchDashboard />;
}
