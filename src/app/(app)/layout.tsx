import { requireSession } from "@/lib/auth";
import { yearTree } from "@/lib/queries";
import { Sidebar } from "@/components/sidebar";
import { Pwa } from "@/components/pwa";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  const tree = yearTree();
  return (
    <div className="min-h-dvh">
      <Sidebar tree={tree} />
      <div className="lg:pl-72">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
      <Pwa />
    </div>
  );
}
