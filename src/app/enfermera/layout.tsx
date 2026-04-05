import React from "react";
import AuthGuard from "@/components/auth/AuthGuard";
import NurseSidebar from "@/components/layouts/NurseSidebar";

export default function EnfermeraLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard requiredRole="Nurse">
      <div className="flex min-h-screen bg-muted/30">
        {/* Sidebar desktop */}
        <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-sidebar">
          <NurseSidebar />
        </aside>
        {/* Main content */}
        <div className="flex flex-1 flex-col min-w-0">
          <main className="flex-1 p-4 sm:p-6 max-w-350">
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
