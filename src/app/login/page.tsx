import type { Metadata } from "next";
import { LoginForm } from "./login-form";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Giriş" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-brand px-4">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-2 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo size={52} />
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur sm:p-8">
          <h1 className="text-center text-lg font-semibold text-white">Arşive giriş</h1>
          <p className="mt-1 text-center text-sm text-slate-300">Devam etmek için şifrenizi girin.</p>
          <LoginForm next={next && next.startsWith("/") ? next : "/"} />
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">
          Merit Arşiv · mail ekleri belge yönetimi
        </p>
      </div>
    </main>
  );
}
