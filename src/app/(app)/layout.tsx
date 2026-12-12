import { requireSession } from "@/lib/auth";
import { listGroups, listYears } from "@/lib/queries";
import { Sidebar } from "@/components/sidebar";
import { Pwa } from "@/components/pwa";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  const groups = listGroups();
  const years = listYears();
  return (
    <div className="min-h-dvh">
      <Sidebar groups={groups} years={years} />
      <div className="lg:pl-72">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
      <Pwa />
    </div>
  );
}
