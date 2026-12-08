export type Tone = "ok" | "warn" | "bad" | "neutral" | "wine" | "info";

export const STATUS: Record<string, { label: string; tone: Tone }> = {
  new: { label: "Nouvelle", tone: "wine" },
  confirmed: { label: "Confirmée", tone: "info" },
  shipped: { label: "Expédiée", tone: "warn" },
  delivered: { label: "Livrée", tone: "ok" },
  cancelled: { label: "Annulée", tone: "bad" },
};
