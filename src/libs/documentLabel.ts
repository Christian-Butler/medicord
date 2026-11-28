import i18n from "@/src/libs/i18n";
import type { DocumentCategory } from "@/src/types/documentTypes";
import { MaterialIcons } from "@expo/vector-icons";

// Shared labels and icons let screens show document categories without loading the file picker.
export const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  prescription: "Prescription",
  lab_result: "Lab result",
  referral: "Referral",
  other: "Other",
};

export const CATEGORY_ICONS: Record<DocumentCategory, keyof typeof MaterialIcons.glyphMap> = {
  prescription: "assignment",
  lab_result: "science",
  referral: "forward-to-inbox",
  other: "description",
};

export function categoryLabel(category: DocumentCategory): string {
  return i18n.t(`documents.${category}`, { defaultValue: CATEGORY_LABELS[category] });
}