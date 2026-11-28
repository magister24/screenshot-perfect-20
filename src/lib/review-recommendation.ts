export const reviewRecommendationValues = ["accept", "reject", "minor", "major"] as const;
export type ReviewRecommendation = (typeof reviewRecommendationValues)[number];

export const reviewRecommendationLabels: Record<ReviewRecommendation, string> = {
  accept: "Terima tanpa perubahan",
  reject: "Tolak naskah",
  minor: "Revisi Minor",
  major: "Revisi Mayor",
};

const recognized: Record<string, ReviewRecommendation | "revise"> = {
  accept: "accept",
  reject: "reject",
  minor: "minor",
  major: "major",
  revise: "revise",
  "revisi minor": "minor",
  "minor revision": "minor",
  "minor revisions": "minor",
  "revisi mayor": "major",
  "revisi major": "major",
  "major revision": "major",
  "major revisions": "major",
  "naskah dapat dimuat tanpa perubahan": "accept",
  "naskah tidak dapat dimuat, karena": "reject",
  "naskah dapat dimuat dengan perbaikan berikut": "revise",
};

export function normalizeReviewRecommendation(value: unknown) {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  return Object.hasOwn(recognized, normalized) ? recognized[normalized] : undefined;
}
