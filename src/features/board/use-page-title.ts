// PeekChip fork: page <title> follows the board (S3 → ESP32-S3, C3 → ESP32-C3).
// The upstream titles all hard-code "ESP32-S3 工作台指南"; in C3 mode we swap that part.
import { useTranslation } from "react-i18next";
import { useBoardId } from "@/features/board/board-store";

// i18next's key union is huge here; a plain string keeps tsc happy (keys are still checked
// at the call site by the literal arguments below).
type T = (key: string, vars?: Record<string, unknown>) => string;

export function usePageTitle(key: string, vars?: Record<string, unknown>): string {
  const { t } = useTranslation();
  const title = (t as unknown as T)(key, vars);
  const board = useBoardId();
  return board === "c3" ? title.replace("ESP32-S3", "ESP32-C3") : title;
}
