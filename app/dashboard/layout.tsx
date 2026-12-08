import type { Metadata } from "next";
import { DashboardRoot } from "@/components/dashboard/root";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard Vanilla Vanille" },
  robots: { index: false, follow: false, nocache: true },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardRoot>{children}</DashboardRoot>;
}
