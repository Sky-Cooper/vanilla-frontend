"use client";

import { usePathname } from "next/navigation";
import { AuthProvider, ToastProvider } from "@/lib/dash";
import { Shell } from "./shell";

export function DashboardRoot({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === "/dashboard/login";
  return (
    <ToastProvider>
      <AuthProvider>{isLogin ? children : <Shell>{children}</Shell>}</AuthProvider>
    </ToastProvider>
  );
}
