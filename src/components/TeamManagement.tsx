import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Journal } from "@/lib/journal-domain";
import { addPersonnel, deletePersonnel, getPersonnel, getTeamMembers, setJournalSigner, setTeamMemberRole, updatePersonnel } from "@/lib/team-management.functions";
import { Check, LoaderCircle, Pencil, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";

const roleOptions = [
  { value: "editor", label: "Journal Manager", detail: "Mengelola jurnal dan penandatangan LoA" },
  { value: "reviewer", label: "Reviewer", detail: "Dapat ditugaskan untuk review dan tanda tangan laporan review" },
  { value: "finance", label: "Keuangan", detail: "Penanggung jawab tanda tangan invoice" },
  { value: "admin", label: "Administrator", detail: "Akses penuh pengelolaan sistem" },
] as const;

const personnelRoleLabels = {
  reviewer: "Reviewer",
  editor: "Journal Manager",
  finance: "Keuangan",
  auditor: "Auditor",
} as const;

type Role = typeof roleOptions[number]["value"];
type RoleFilter = Role | "auditor";

export function TeamManagement({ journals, reviewerCount, onManageReviewers }: { journals: Journal[]; reviewerCount: number; onManageReviewers: () => void }) {
  const queryClient = useQueryClient();
  const { data: members = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["team-members"],
    queryFn: () => getTeamMembers(),
  });
  const [busyKey, setBusyKey] = useState("");
  const [activeRoleTab, setActiveRoleTab] = useState<RoleFilter | "all">("all");
  const [selectedSigners, setSelectedSigners] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<(typeof members)[number] | null>(null);
  const [personnelName, setPersonnelName] = useState("");
  const [editingPersonnel, setEditingPersonnel] = useState<(typeof personnel)[number] | null>(null);
  const [editPersonnelName, setEditPersonnelName] = useState("");
  const [editPersonnelTitle, setEditPersonnelTitle] = useState("");
  const [editPersonnelRole, setEditPersonnelRole] = useState<"reviewer" | "editor" | "finance" | "auditor">("reviewer");
  const [personnelRole, setPersonnelRole] = useState<"reviewer" | "editor" | "finance" | "auditor">("reviewer");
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
      const person = personnel.find((item) => item.id === id);
      await deletePersonnel({ data: { id, source: person?.source === "reviewers" ? "reviewers" : "team_personnel" } });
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
      await setJournalSigner({ data: { journalId: journal.id, role, userId: member.user_id } });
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
  const roleTabs: { value: RoleFilter | "all"; label: string }[] = [
    { value: "all", label: "Semua Peran" },
    { value: "reviewer", label: "Reviewer" },
    { value: "editor", label: "Journal Manager" },
    { value: "finance", label: "Keuangan" },
    { value: "auditor", label: "Auditor" },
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
  const countForTab = (role: RoleFilter | "all") =>
    (role === "all" ? members.length + personnel.length : members.filter((member) => member.roles.includes(role)).length + personnel.filter((person) => person.role === role).length);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2"><UserCog className="size-5 text-primary" /><CardTitle>Peran pengguna</CardTitle></div>
            <CardDescription>Kelola akun dan seluruh personel berdasarkan peran, termasuk Reviewer. Personel yang ditambahkan di sini tidak memerlukan akun login.</CardDescription>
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
          {members.length + personnel.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada akun atau personel terdaftar.</p>
          ) : filteredMembers.length + filteredPersonnel.length === 0 ? (
            <div className="rounded-lg border border-dashed px-4 py-8 text-center">
              <p className="font-medium">Belum ada data untuk peran ini</p>
              <p className="mt-1 text-sm text-muted-foreground">Tambahkan akun atau personel dengan peran ini.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead className="bg-muted/60">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Nama / Identitas</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Jenis akses</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Peran</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredMembers.map((member) => (
                    <tr key={member.user_id} className="align-top">
                      <td className="px-4 py-3">
                        <p className="font-semibold">{member.full_name || "Tanpa nama"}</p>
                        <p className="mt-0.5 break-all text-xs text-muted-foreground">{member.email}</p>
                        {member.affiliation && <p className="mt-1 text-xs text-muted-foreground">{member.affiliation}</p>}
                      </td>
                      <td className="px-4 py-3"><Badge variant="outline">Akun login</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex max-w-[360px] flex-wrap gap-1.5">
                          {member.roles.map((role) => {
                            const option = roleOptions.find((item) => item.value === role);
                            return <Badge key={role} variant="secondary">{option?.label ?? role}</Badge>;
                          })}
                          {member.roles.length === 0 && <span className="text-xs text-muted-foreground">Belum ada peran</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3"><Badge variant="secondary">Aktif</Badge></td>
                      <td className="px-4 py-3 text-right">
                        <Button type="button" size="sm" variant="outline" disabled={busyKey !== ""}
                          onClick={() => setSelectedMember(member)}>
                          <UserCog className="mr-2 size-4" />Kelola Peran
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filteredPersonnel.map((person) => (
                    <tr key={person.id} className="align-top">
                      <td className="px-4 py-3">
                        <p className="font-semibold">{person.fullName}</p>
                        {person.title && <p className="mt-0.5 text-xs text-muted-foreground">{person.title}</p>}
                        {person.email && <p className="mt-0.5 break-all text-xs text-muted-foreground">{person.email}</p>}
                        {person.affiliation && <p className="mt-1 text-xs text-muted-foreground">{person.affiliation}</p>}
                      </td>
                      <td className="px-4 py-3"><Badge variant="outline">Personel non-login</Badge></td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">{personnelRoleLabels[person.role]}</Badge>
                      </td>
                      <td className="px-4 py-3"><Badge variant="secondary">{person.source === "reviewers" ? "Reviewer aktif" : "Terdaftar"}</Badge></td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" disabled={busyKey !== ""} onClick={() => {
                            setEditingPersonnel(person);
                            setEditPersonnelName(person.fullName);
                            setEditPersonnelTitle(person.title ?? "");
                            setEditPersonnelRole(person.role as typeof editPersonnelRole);
                          }}>
                            <Pencil className="mr-2 size-3.5" />Edit
                          </Button>
                          <Button size="sm" variant="outline" disabled={busyKey !== ""} onClick={() => void removePersonnel(person.id)}>
                            {busyKey === person.id ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
                            {person.source === "reviewers" ? "Nonaktifkan" : "Hapus"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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
          <p className="text-xs text-muted-foreground">Seluruh personel Reviewer yang sudah terdaftar pada modul Reviewer kini ditampilkan pada tab Reviewer di Manajemen Peran. Reviewer yang dinonaktifkan tidak lagi muncul pada daftar aktif. Penugasan review tetap menggunakan data reviewer yang sama.</p>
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
            {editingPersonnel?.role === "reviewer" && (
              <div className="space-y-2">
                <label htmlFor="edit-personnel-title" className="text-sm font-medium">Jabatan reviewer</label>
                <input id="edit-personnel-title" value={editPersonnelTitle}
                  onChange={(event) => setEditPersonnelTitle(event.target.value)} maxLength={160}
                  placeholder="Contoh: Dr., M.H., Guru Besar"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" />
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">Peran</label>
              <Select value={personnelRole} onValueChange={(value) => setPersonnelRole(value as typeof personnelRole)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                  <SelectItem value="editor">Journal Manager</SelectItem>
                  <SelectItem value="finance">Finance</SelectItem>
                  <SelectItem value="auditor">Auditor</SelectItem>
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

      <Dialog open={editingPersonnel !== null} onOpenChange={(open) => { if (!open) setEditingPersonnel(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit personel</DialogTitle>
            <DialogDescription>Perbarui nama atau peran personel. Perubahan akan digunakan pada daftar Manajemen Peran.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label htmlFor="edit-personnel-full-name" className="text-sm font-medium">Nama lengkap</label>
              <input id="edit-personnel-full-name" value={editPersonnelName} onChange={(event) => setEditPersonnelName(event.target.value)} maxLength={160} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Peran</label>
              <Select value={editPersonnelRole} onValueChange={(value) => setEditPersonnelRole(value as typeof editPersonnelRole)} disabled={editingPersonnel?.source === "reviewers"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                  <SelectItem value="editor">Journal Manager</SelectItem>
                  <SelectItem value="finance">Keuangan</SelectItem>
                  <SelectItem value="auditor">Auditor</SelectItem>
                </SelectContent>
              </Select>
              {editingPersonnel?.source === "reviewers" && <p className="text-xs text-muted-foreground">Peran Reviewer berasal dari modul Reviewer dan tidak dapat diubah di sini.</p>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingPersonnel(null)}>Batal</Button>
            <Button disabled={editPersonnelName.trim().length < 2 || busyKey !== ""} onClick={async () => {
              if (!editingPersonnel) return;
              setBusyKey("personnel-edit");
              setNotice("");
              try {
                await updatePersonnel({ data: {
                  id: editingPersonnel.id,
                  source: editingPersonnel.source === "reviewers" ? "reviewers" : "team_personnel",
                  fullName: editPersonnelName,
                  role: editingPersonnel.source === "reviewers" ? "reviewer" : editPersonnelRole,
                  title: editPersonnelTitle,
                } });
                await queryClient.invalidateQueries({ queryKey: ["team-personnel"] });
                setEditingPersonnel(null);
                setNotice("Data personel berhasil diperbarui.");
              } catch (error) {
                setNotice(error instanceof Error ? error.message : "Data personel gagal diperbarui.");
              } finally {
                setBusyKey("");
              }
            }}>
              {busyKey === "personnel-edit" ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
              Simpan perubahan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={selectedMember !== null} onOpenChange={(open) => { if (!open) setSelectedMember(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Kelola peran akun</DialogTitle>
            <DialogDescription>
              {selectedMember?.full_name || selectedMember?.email || "Pengguna"} · Pilih peran yang aktif untuk akun ini.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {roleOptions.map((role) => {
              const active = selectedMember?.roles.includes(role.value) ?? false;
              const key = (selectedMember?.user_id ?? "") + role.value;
              return (
                <label key={role.value} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 accent-primary"
                    checked={active}
                    disabled={!selectedMember || busyKey !== ""}
                    onChange={(event) => {
                      if (selectedMember) void changeRole(selectedMember.user_id, role.value, event.target.checked);
                    }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{role.label}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{role.detail}</span>
                  </span>
                  {busyKey === key && <LoaderCircle className="size-4 animate-spin text-muted-foreground" />}
                  {active && busyKey !== key && <Badge variant="secondary">Aktif</Badge>}
                </label>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedMember(null)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
