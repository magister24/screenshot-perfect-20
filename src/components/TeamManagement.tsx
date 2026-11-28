import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Journal } from "@/lib/journal-domain";
import { getTeamMembers, setJournalSigner, setTeamMemberRole } from "@/lib/team-management.functions";
import { Check, LoaderCircle, Plus, ShieldCheck, UserCog, Users } from "lucide-react";

const roleOptions = [
  { value: "editor", label: "Journal Manager", detail: "Mengelola jurnal dan penandatangan LoA" },
  { value: "reviewer", label: "Reviewer", detail: "Dapat ditugaskan untuk review dan tanda tangan laporan review" },
  { value: "finance", label: "Keuangan", detail: "Penanggung jawab tanda tangan invoice" },
  { value: "author", label: "Penulis", detail: "Akses sebagai penulis" },
  { value: "admin", label: "Administrator", detail: "Akses penuh pengelolaan sistem" },
] as const;

type Role = typeof roleOptions[number]["value"];

export function TeamManagement({ journals, reviewerCount, onManageReviewers }: { journals: Journal[]; reviewerCount: number; onManageReviewers: () => void }) {
  const queryClient = useQueryClient();
  const { data: members = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["team-members"],
    queryFn: () => getTeamMembers(),
  });
  const [busyKey, setBusyKey] = useState("");
  const [selectedSigners, setSelectedSigners] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newMemberId, setNewMemberId] = useState("");
  const [newRole, setNewRole] = useState<"reviewer" | "editor" | "finance">("reviewer");

  useEffect(() => {
    if (!members.length) return;
    setSelectedSigners((current) => {
      const next = { ...current };
      for (const journal of journals) {
        const manager = members.find((member) => member.full_name === journal.manager_name && member.roles.includes("editor"));
        const finance = members.find((member) => member.full_name === journal.finance_name && member.roles.includes("finance"));
        const managerKey = journal.id + ":editor";
        const financeKey = journal.id + ":finance";
        if (next[managerKey] === undefined && manager) next[managerKey] = manager.user_id;
        if (next[financeKey] === undefined && finance) next[financeKey] = finance.user_id;
      }
      return next;
    });
  }, [journals, members]);

  const changeRole = async (userId: string, role: Role, enabled: boolean) => {
    const key = userId + role;
    setBusyKey(key);
    setNotice("");
    try {
      await setTeamMemberRole({ data: { userId, role, enabled } });
      await queryClient.invalidateQueries({ queryKey: ["team-members"] });
      setNotice("Peran berhasil diperbarui.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Perubahan peran gagal disimpan.");
    } finally {
      setBusyKey("");
    }
  };

  const saveJournalSigner = async (journal: Journal, role: "editor" | "finance") => {
    const userId = selectedSigners[`${journal.id}:${role}`];
    const member = members.find((item) => item.user_id === userId && item.roles.includes(role));
    if (!member) {
      setNotice("Pilih pengguna aktif yang memiliki peran sesuai.");
      return;
    }
    setBusyKey(journal.id + role);
    setNotice("");
    try {
      await setJournalSigner({ data: { journalId: journal.id, role, userId } });
      setNotice(`Penandatangan ${role === "editor" ? "LoA" : "invoice"} untuk ${journal.name} berhasil diperbarui.`);
      await queryClient.invalidateQueries({ queryKey: ["journal-workspace"] });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Penandatangan jurnal tidak dapat disimpan.");
    } finally {
      setBusyKey("");
    }
  };

  if (isLoading) return <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Memuat daftar pengguna…</div>;
  if (isError) {
    const errorMessage = error instanceof Error ? error.message : "Terjadi kesalahan yang belum dikenali.";
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <div className="space-y-1">
            <p className="font-semibold text-destructive">Manajemen peran gagal dimuat</p>
            <p className="text-sm text-muted-foreground">{errorMessage}</p>
          </div>
          <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
            Jika pesan menyebut role Administrator, akun Anda perlu diberi role admin. Jika menyebut SUPABASE_SERVICE_ROLE_KEY, konfigurasi server Supabase perlu dilengkapi di Secrets Lovable.
          </div>
          <Button variant="outline" onClick={() => void refetch()}>Coba lagi</Button>
        </CardContent>
      </Card>
    );
  }

  const eligible = (role: Role) => members.filter((member) => member.roles.includes(role));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2"><UserCog className="size-5 text-primary" /><CardTitle>Peran pengguna</CardTitle></div>
            <CardDescription>Kelola hak akses akun yang sudah terdaftar. Untuk membuat akun baru, gunakan undangan melalui pengaturan autentikasi Supabase/Lovable.</CardDescription>
          </div>
          <Button onClick={() => { setNewMemberId(""); setNewRole("reviewer"); setAddDialogOpen(true); }}><Plus className="mr-2 size-4" />Tambah Personel</Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {notice && <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">{notice}</p>}
          {members.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada akun terdaftar.</p> : members.map((member) => (
            <div key={member.user_id} className="rounded-lg border p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <p className="font-semibold">{member.full_name || "Tanpa nama"}</p>
                  <p className="break-all text-xs text-muted-foreground">{member.email}</p>
                  {member.affiliation && <p className="mt-1 text-xs text-muted-foreground">{member.affiliation}</p>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {member.roles.map((role) => {
                    const option = roleOptions.find((item) => item.value === role);
                    return <Badge key={role} variant="secondary">{option?.label ?? role}</Badge>;
                  })}
                  {member.roles.length === 0 && <Badge variant="outline">Belum ada peran</Badge>}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {roleOptions.map((role) => {
                  const active = member.roles.includes(role.value);
                  const key = member.user_id + role.value;
                  return (
                    <Button key={role.value} type="button" size="sm" variant={active ? "default" : "outline"}
                      disabled={busyKey !== ""} onClick={() => void changeRole(member.user_id, role.value, !active)}>
                      {busyKey === key ? <LoaderCircle className="size-3 animate-spin" /> : active ? <Check className="size-3" /> : null}
                      {active ? "Hapus " : "Tambah "}{role.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2"><Users className="size-5 text-primary" /><CardTitle>Manajemen reviewer</CardTitle></div>
          <CardDescription>Kelola daftar reviewer, afiliasi, bidang keahlian, dan identitas reviewer yang digunakan dalam penugasan serta tanda tangan QR.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-2xl font-semibold tabular-nums">{reviewerCount}</p>
            <p className="text-xs text-muted-foreground">Data reviewer terdaftar</p>
          </div>
          <Button onClick={onManageReviewers}><Users className="mr-2 size-4" />Buka data reviewer</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary" /><CardTitle>Penandatangan QR per jurnal</CardTitle></div>
          <CardDescription>Pilih pemegang peran resmi untuk dokumen baru. Nama penandatangan disimpan pada profil jurnal; dokumen yang sudah diterbitkan tetap mempertahankan nama penandatangan saat diterbitkan.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {journals.length === 0 ? <p className="text-sm text-muted-foreground">Tambahkan jurnal terlebih dahulu.</p> : journals.map((journal) => (
            <div key={journal.id} className="grid gap-4 rounded-lg border p-4 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
              <div><p className="font-semibold">{journal.name}</p><p className="text-xs text-muted-foreground">{journal.code}</p></div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Journal Manager · LoA</label>
                <Select value={selectedSigners[journal.id + ":editor"] ?? ""} onValueChange={(value) => setSelectedSigners((current) => ({ ...current, [journal.id + ":editor"]: value }))}>
                  <SelectTrigger><SelectValue placeholder={journal.manager_name || "Pilih Journal Manager"} /></SelectTrigger>
                  <SelectContent>{eligible("editor").map((member) => <SelectItem key={member.user_id} value={member.user_id}>{member.full_name} · {member.email}</SelectItem>)}</SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">Saat ini: {journal.manager_name || "Belum ditentukan"}</p>
                <Button size="sm" variant="outline" disabled={busyKey !== "" || !selectedSigners[journal.id + ":editor"]} onClick={() => void saveJournalSigner(journal, "editor")}>Simpan penandatangan LoA</Button>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Keuangan · Invoice</label>
                <Select value={selectedSigners[journal.id + ":finance"] ?? ""} onValueChange={(value) => setSelectedSigners((current) => ({ ...current, [journal.id + ":finance"]: value }))}>
                  <SelectTrigger><SelectValue placeholder={journal.finance_name || "Pilih petugas keuangan"} /></SelectTrigger>
                  <SelectContent>{eligible("finance").map((member) => <SelectItem key={member.user_id} value={member.user_id}>{member.full_name} · {member.email}</SelectItem>)}</SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">Saat ini: {journal.finance_name || "Belum ditentukan"}</p>
                <Button size="sm" variant="outline" disabled={busyKey !== "" || !selectedSigners[journal.id + ":finance"]} onClick={() => void saveJournalSigner(journal, "finance")}>Simpan penandatangan invoice</Button>
              </div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Reviewer tetap dikelola melalui menu Reviewer. Akun yang diberi peran Reviewer harus memiliki data pada daftar Reviewer agar dapat dipilih sebagai penandatangan laporan review.</p>
        </CardContent>
      </Card>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah personel</DialogTitle>
            <DialogDescription>Pilih akun yang sudah terdaftar, lalu tentukan peran Reviewer, Journal Manager, atau Keuangan. Akun baru harus diundang terlebih dahulu melalui autentikasi Supabase/Lovable.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Akun pengguna</label>
              <Select value={newMemberId} onValueChange={setNewMemberId}>
                <SelectTrigger><SelectValue placeholder="Pilih pengguna" /></SelectTrigger>
                <SelectContent>
                  {members.map((member) => (
                    <SelectItem key={member.user_id} value={member.user_id}>
                      {member.full_name || member.email} · {member.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Peran yang akan diberikan</label>
              <Select value={newRole} onValueChange={(value) => setNewRole(value as "reviewer" | "editor" | "finance")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                  <SelectItem value="editor">Journal Manager</SelectItem>
                  <SelectItem value="finance">Keuangan</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{roleOptions.find((role) => role.value === newRole)?.detail}</p>
            </div>
            {newMemberId && members.find((member) => member.user_id === newMemberId)?.roles.includes(newRole) && (
              <p className="text-sm text-amber-700">Pengguna ini sudah memiliki peran tersebut.</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Batal</Button>
            <Button
              disabled={!newMemberId || busyKey !== "" || Boolean(members.find((member) => member.user_id === newMemberId)?.roles.includes(newRole))}
              onClick={async () => {
                await changeRole(newMemberId, newRole, true);
                setAddDialogOpen(false);
              }}
            >
              <Plus className="mr-2 size-4" />Tambahkan peran
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
