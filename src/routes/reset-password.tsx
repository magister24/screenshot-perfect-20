import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Pemulihan kata sandi | Legal Advice JM" },
      { name: "description", content: "Pulihkan akses akun ruang kerja editorial Legal Advice JM." },
      { property: "og:title", content: "Pemulihan kata sandi | Legal Advice JM" },
      { property: "og:description", content: "Pulihkan akses akun ruang kerja editorial Legal Advice JM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const type = new URLSearchParams(window.location.hash.slice(1)).get("type");
    setRecoveryReady(type === "recovery");
  }, []);

  const requestReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setMessage(error ? "Email pemulihan belum dapat dikirim. Coba lagi nanti." : "Jika akun tersedia, tautan pemulihan akan dikirim ke email Anda.");
    setBusy(false);
  };

  const savePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      setMessage("Gunakan kata sandi dengan sedikitnya 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Konfirmasi kata sandi belum sama.");
      return;
    }
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setMessage("Kata sandi belum dapat diperbarui. Buka kembali tautan dari email pemulihan.");
      setBusy(false);
      return;
    }
    await navigate({ to: "/workspace", replace: true });
    setBusy(false);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <section className="w-full max-w-md">
        <Link to="/" className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Kembali ke masuk</Link>
        <div className="mb-5 flex size-11 items-center justify-center rounded-md bg-primary text-primary-foreground"><KeyRound className="size-5" /></div>
        <h1 className="text-2xl font-bold">{recoveryReady ? "Buat kata sandi baru" : "Pulihkan akses akun"}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{recoveryReady ? "Pilih kata sandi baru untuk akun jurnal Anda." : "Kami akan mengirim tautan pemulihan ke alamat email akun Anda."}</p>
        {message && <p role="status" className="mt-5 rounded-md border bg-muted/50 px-3 py-2.5 text-sm">{message}</p>}
        {recoveryReady ? (
          <form onSubmit={savePassword} className="mt-6 space-y-4">
            <div><Label htmlFor="new-password" className="mb-1.5 block text-xs font-semibold">Kata sandi baru</Label><Input id="new-password" type="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
            <div><Label htmlFor="confirm-password" className="mb-1.5 block text-xs font-semibold">Ulangi kata sandi</Label><Input id="confirm-password" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></div>
            <Button className="w-full" disabled={busy}>{busy ? "Menyimpan…" : "Simpan kata sandi"}</Button>
          </form>
        ) : (
          <form onSubmit={requestReset} className="mt-6 space-y-4">
            <div><Label htmlFor="recovery-email" className="mb-1.5 block text-xs font-semibold">Alamat email</Label><div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="pl-9" /></div></div>
            <Button className="w-full" disabled={busy}>{busy ? "Mengirim…" : "Kirim tautan pemulihan"}</Button>
          </form>
        )}
      </section>
    </main>
  );
}