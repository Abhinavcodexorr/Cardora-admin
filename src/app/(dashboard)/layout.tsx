import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-1">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col bg-[radial-gradient(70rem_28rem_at_85%_-8%,rgb(0_175_102/0.09),transparent)]">
        <Topbar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-5 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
