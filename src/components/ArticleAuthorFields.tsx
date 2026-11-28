import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Json } from "@/integrations/supabase/types";
import { readArticleAuthors } from "@/lib/journal-domain";

export type AuthorDraft = {
  id: string;
  name: string;
  email: string;
  affiliation: string;
  corresponding: boolean;
  source?: Record<string, Json | undefined>;
};

function newAuthor(corresponding = false): AuthorDraft {
  return { id: crypto.randomUUID(), name: "", email: "", affiliation: "", corresponding };
}

export function authorDrafts(authors: unknown): AuthorDraft[] {
  const existing = readArticleAuthors(authors);
  if (!existing.length) return [newAuthor(true)];
  const selected = Math.max(
    0,
    existing.findIndex((author) => author.corresponding),
  );
  return existing.map((author, index) => ({
    ...author,
    id: crypto.randomUUID(),
    corresponding: index === selected,
  }));
}

export function ArticleAuthorFields({
  authors,
  onChange,
}: {
  authors: AuthorDraft[];
  onChange: (authors: AuthorDraft[]) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-semibold">Penulis artikel</legend>
      {authors.map((author, index) => {
        function update(field: "name" | "email" | "affiliation", value: string) {
          onChange(
            authors.map((entry) => (entry.id === author.id ? { ...entry, [field]: value } : entry)),
          );
        }
        return (
          <div key={author.id} className="space-y-3 rounded-md border p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">Penulis {index + 1}</span>
              {authors.length > 1 && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Hapus penulis ${index + 1}`}
                  onClick={() => {
                    const remaining = authors.filter((entry) => entry.id !== author.id);
                    onChange(
                      author.corresponding
                        ? remaining.map((entry, position) => ({
                            ...entry,
                            corresponding: position === 0,
                          }))
                        : remaining,
                    );
                  }}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor={`author-name-${author.id}`}>Nama lengkap</Label>
                <Input
                  id={`author-name-${author.id}`}
                  required
                  value={author.name}
                  onChange={(event) => update("name", event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor={`author-email-${author.id}`}>
                  {author.corresponding ? "Email korespondensi" : "Email"}
                </Label>
                <Input
                  id={`author-email-${author.id}`}
                  type="email"
                  required={author.corresponding}
                  value={author.email}
                  onChange={(event) => update("email", event.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor={`author-affiliation-${author.id}`}>Afiliasi</Label>
                <Input
                  id={`author-affiliation-${author.id}`}
                  value={author.affiliation}
                  onChange={(event) => update("affiliation", event.target.value)}
                />
              </div>
            </div>
            <Label className="flex items-center gap-2">
              <input
                type="radio"
                name="corresponding-author"
                checked={author.corresponding}
                onChange={() =>
                  onChange(
                    authors.map((entry) => ({
                      ...entry,
                      corresponding: entry.id === author.id,
                    })),
                  )
                }
              />
              Penulis korespondensi
            </Label>
          </div>
        );
      })}
      <Button type="button" variant="outline" onClick={() => onChange([...authors, newAuthor()])}>
        <Plus /> Tambah penulis
      </Button>
    </fieldset>
  );
}
