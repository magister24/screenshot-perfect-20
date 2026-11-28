import type { Journal } from "./journal-domain";

export const loaJournalManagerRole = "Journal Manager";

export function loaJournal<T extends Pick<Journal, "id">>(
  journals: T[],
  articleJournalId: string | null | undefined,
) {
  return articleJournalId
    ? journals.find((journal) => journal.id === articleJournalId)
    : journals.length === 1
      ? journals[0]
      : undefined;
}

export function loaSignatory(
  journal: Pick<Journal, "manager_name"> | undefined,
  issued?: Record<string, unknown>,
) {
  if (typeof issued?.["signatory_name"] === "string" && issued["signatory_name"].trim()) {
    return {
      signatory_name: issued["signatory_name"],
      signatory_role:
        typeof issued["signatory_role"] === "string" ? issued["signatory_role"] : null,
      reviewer_id: typeof issued["reviewer_id"] === "string" ? issued["reviewer_id"] : null,
    };
  }
  const name = journal?.manager_name?.trim();
  if (!name) return undefined;
  return { signatory_name: name, signatory_role: loaJournalManagerRole, reviewer_id: null };
}
