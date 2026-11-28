import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Journal } from "@/lib/journal-domain";
import { addPersonnel, deletePersonnel, getPersonnel, getTeamMembers, setJournalSigner, setTeamMemberRole } from "@/lib/team-management.functions";
import { Check, LoaderCircle, Plus, ShieldCheck, Trash2, UserCog, Users } from "lucide-react";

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
  const [activeRoleTab, setActiveRoleTab] = useState<Role | "all">("all");
  const [selectedSigners, setSelectedSigners] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [personnelName, setPersonnelName] = useState("");
  const [personnelRole, setPersonnelRole] = useState<"reviewer" | "editor" | "finance" | "author">("reviewer");
  const { data: personnel = [], isLoading: personnelLoading } = useQuery({
    queryKey: ["team-personnel"],
    queryFn: () => getPersonnel(),
  });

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

  const savePersonnel = async () => {
    setBusyKey("personnel-save");
    setNotice("");
    try {
      await addPersonnel({ data: { fullName: personnelName, role: personnelRole } });
      setPersonnelName("");
      await queryClient.invalidateQueries({ queryKey: ["team-personnel"] });
      setAddDialogOpen(false);
      setNotice("Personel berhasil ditambahkan.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Personel gagal ditambahkan.");
    } finally {
      setBusyKey("");
    }
  };

  const removePersonnel = async (id: string) => {
    setBusyKey(id);
    setNotice("");
    try {
      await deletePersonnel({ data: { id } });
      await queryClient.invalidateQueries({ queryKey: ["team-personnel"] });
      setNotice("Personel berhasil dihapus.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Personel gagal dihapus.");
    } finally {
      setBusyKey("");
    }
  };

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
  const roleTabs: { value: Role | "all"; label: string }[] = [
    { value: "all", label: "Semua Peran" },
    { value: "reviewer", label: "Reviewer" },
    { value: "finance", label: "Keuangan" },
    { value: "editor", label: "Journal Manager" },
    { value: "author", label: "Penulis" },
    { value: "admin", label: "Administrator" },
  ];
  // The tabs intentionally combine login accounts and manually added non-login personnel.
  // Keep their source identity so account role controls are never shown for personnel records.
  const filteredMembers = activeRoleTab === "all"
    ? members
    : members.filter((member) => member.roles.includes(activeRoleTab));
  const filteredPersonnel = activeRoleTab === "all"
    ? personnel
    : personnel.filter((person) => person.role === activeRoleTab);
  const countForTab = (role: Role | "all") =>
    (role === "all" ? members.length + personnel.length : members.filter((member) => member.roles.includes(role)).length + personnel.filter((person) => person.role === role).length);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2"><UserCog className="size-5 text-primary" /><CardTitle>Peran pengguna</CardTitle></div>
            <CardDescription>Kelola hak akses akun yang sudah terdaftar. Untuk membuat akun baru, gunakan undangan melalui pengaturan autentikasi Supabase/Lovable.</CardDescription>
          </div>
          <Button onClick={() => { setPersonnelName(""); setPersonnelRole("reviewer"); setAddDialogOpen(true); }}><Plus className="mr-2 size-4" />Tambah Personel</Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {personnelLoading && <p className="text-xs text-muted-foreground">Memuat data personel…</p>}
          {notice && <p role="status" className="rounded-md border bg-muted px-3 py-2 text-sm">{notice}</p>}
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2" role="tablist" aria-label="Filter peran pengguna">
            {roleTabs.map((tab) => {
              const count = countForTab(tab.value);
              const active = activeRoleTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveRoleTab(tab.value)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${active ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  {tab.label}
                  <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{count}</span>
                </button>
              );
            })}
          </div>
          {members.length + personnel.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada akun atau personel terdaftar.</p> : filteredMembers.length + filteredPersonnel.length === 0 ? <div className="rounded-lg border border-dashed px-4 py-8 text-center"><p className="font-medium">Belum ada data untuk peran ini</p><p className="mt-1 text-sm text-muted-foreground">Tambahkan akun atau personel dengan peran ini.</p></div> : (
            <>
              {filteredMembers.map((member) => (
                <div key={member.user_id} className="rounded-lg border p-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <p className="font-semibold">{member.full_name || "Tanpa nama"}</p>
                      <p className="break-all text-xs text-muted-foreground">{member.email}</p>
                      {member.affiliation && <p className="mt-1 text-xs text-muted-foreground">{member.affiliation}</p>}
                      <Badge variant="outline" className="mt-2">Akun login</Badge>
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
              {filteredPersonnel.map((person) => (
                <div key={person.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold">{person.fullName}</p>
                    <Badge variant="secondary" className="mt-1">{roleOptions.find((item) => item.value === person.role)?.label ?? person.role}</Badge>
                    <div><Badge variant="outline" className="mt-2">Personel non-login</Badge></div>
                  </div>
                  <Button size="sm" variant="outline" disabled={busyKey !== ""} onClick={() => void removePersonnel(person.id)}>
                    {busyKey === person.id ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}Hapus personel
                  </Button>
                </div>
              ))}
            </>
          )}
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
            <DialogDescription>Masukkan nama lengkap dan pilih peran. Personel yang ditambahkan tidak memerlukan akun login.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label htmlFor="personnel-full-name" className="text-sm font-medium">Nama lengkap</label>
              <input id="personnel-full-name" value={personnelName} onChange={(event) => setPersonnelName(event.target.value)} maxLength={160} placeholder="Masukkan nama lengkap" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Peran</label>
              <Select value={personnelRole} onValueChange={(value) => setPersonnelRole(value as typeof personnelRole)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                  <SelectItem value="editor">Journal Manager</SelectItem>
                  <SelectItem value="finance">Finance</SelectItem>
                  <SelectItem value="author">Author</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Batal</Button>
            <Button disabled={personnelName.trim().length < 2 || busyKey !== ""} onClick={() => void savePersonnel()}>
              {busyKey === "personnel-save" ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <Plus className="mr-2 size-4" />}Simpan personel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
