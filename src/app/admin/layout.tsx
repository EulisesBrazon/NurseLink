import React from "react";
import AuthGuard from "@/components/auth/AuthGuard";
import AdminSidebar from "@/components/layouts/AdminSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard requiredRole="SuperAdmin">
      <div className="flex min-h-screen bg-muted/30">
        <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-sidebar">
          <AdminSidebar />
        </aside>
        <div className="flex flex-1 flex-col min-w-0">
          <DashboardHeader />
          <main className="flex-1 p-4 sm:p-6 max-w-[1400px]">
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
