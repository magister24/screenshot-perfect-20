import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, LoaderCircle, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Masuk ke Legal Advice JM | JurnalDesk AI" },
      { name: "description", content: "Masuk ke ruang kerja editorial Legal Advice JM untuk mengelola jurnal dan naskah ilmiah." },
      { property: "og:title", content: "Masuk ke Legal Advice JM | JurnalDesk AI" },
      { property: "og:description", content: "Akses ruang kerja editorial Legal Advice JM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignInPage,
});

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (data.user) void navigate({ to: "/workspace", replace: true });
      setChecking(false);
    });
    return () => { active = false; };
  }, [navigate]);

  const handleEmailSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMessage("Email atau kata sandi tidak cocok. Pastikan akun sudah diundang dan alamat email telah diverifikasi.");
      setBusy(false);
      return;
    }
    await navigate({ to: "/workspace", replace: true });
    setBusy(false);
  };

  const handleSocialSignIn = async (provider: "google" | "lovable") => {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) {
        setMessage("Proses masuk tidak berhasil. Coba lagi atau gunakan email dan kata sandi.");
        setBusy(false);
        return;
      }
      if (result.redirected) return;
      await navigate({ to: "/workspace", replace: true });
    } catch (error) {
      console.error("Social sign-in failed.", error);
      setMessage("Proses masuk tidak berhasil. Coba lagi.");
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
        <section className="relative hidden overflow-hidden bg-sidebar text-sidebar-foreground lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:px-16">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground"><BookOpen className="size-5" /></div>
            <div><p className="text-sm font-bold">Legal Advice JM</p><p className="text-xs text-sidebar-foreground/65">JurnalDesk AI</p></div>
          </div>
          <div className="relative z-10 max-w-xl py-12">
            <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-sidebar-border px-3 py-1.5 text-xs text-sidebar-foreground/80"><ShieldCheck className="size-4 text-sidebar-primary" /> Ruang editorial terverifikasi</div>
            <h1 className="max-w-lg text-4xl font-bold leading-tight">Kelola jurnal ilmiah dengan alur yang tertata.</h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-sidebar-foreground/70">Naskah, review sejawat, surat penerimaan, dan pembayaran APC tersusun dalam satu ruang kerja.</p>
          </div>
          <p className="text-xs text-sidebar-foreground/50">Akses ruang kerja hanya untuk akun yang diundang.</p>
          <div aria-hidden="true" className="absolute bottom-28 right-0 h-56 w-56 translate-x-1/3 rounded-full border border-sidebar-border/70" />
          <div aria-hidden="true" className="absolute bottom-36 right-12 h-32 w-32 rounded-full border border-sidebar-border/60" />
        </section>

        <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[420px]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground"><BookOpen className="size-5" /></div>
              <div><p className="text-sm font-bold">Legal Advice JM</p><p className="text-xs text-muted-foreground">JurnalDesk AI</p></div>
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">EDITORIAL WORKSPACE</p>
            <h2 className="mt-2 text-2xl font-bold">Masuk ke akun Anda</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Gunakan akun jurnal yang telah diundang. Email harus diverifikasi sebelum mengakses data.</p>

            {message && <p role="alert" className="mt-5 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{message}</p>}

            <form onSubmit={handleEmailSignIn} className="mt-7 space-y-4">
              <div><Label htmlFor="sign-in-email" className="mb-1.5 block text-xs font-semibold">Alamat email</Label><div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="sign-in-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@institusi.ac.id" className="pl-9" /></div></div>
              <div><div className="mb-1.5 flex items-center justify-between gap-2"><Label htmlFor="sign-in-password" className="text-xs font-semibold">Kata sandi</Label><Link to="/reset-password" className="text-xs font-medium text-primary hover:underline">Lupa kata sandi?</Link></div><div className="relative"><LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="sign-in-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kata sandi" className="pl-9" /></div></div>
              <Button type="submit" className="h-11 w-full" disabled={busy || checking}>
                {busy || checking ? <LoaderCircle className="animate-spin" /> : <LockKeyhole />}
                {checking ? "Memeriksa sesi…" : busy ? "Memproses…" : "Masuk dengan email"}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" /><span>atau lanjutkan dengan</span><span className="h-px flex-1 bg-border" /></div>
            <div className="space-y-3">
              <Button type="button" variant="outline" className="h-11 w-full justify-center text-sm font-medium" disabled={busy} onClick={() => void handleSocialSignIn("google")}><GoogleMark /> Lanjutkan dengan Google</Button>
              <Button type="button" variant="outline" className="h-11 w-full justify-center text-sm font-medium" disabled={busy} onClick={() => void handleSocialSignIn("lovable")}><LovableMark className="size-[18px]" /> Lanjutkan dengan Lovable</Button>
            </div>

            <p className="mt-7 border-t pt-5 text-center text-xs leading-5 text-muted-foreground">Belum memiliki akses? Minta pengelola jurnal mengundang akun Anda.</p>
          </div>
        </section>
      </div>
    </main>
  );
}