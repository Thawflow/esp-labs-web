// PeekChip fork: the guide's two boards.
//
// Upstream targets one board (ESP32-S3 DevKitC-1 N16R8). Our fork adds a second:
// ESP32-C3 SuperMini. A board is a site mode: the same pages, the same look, but only
// the lessons that actually run on that board, with that board's pin header.
//
// New file — not part of upstream.

export type BoardId = "s3" | "c3";

export interface BoardSpec {
  readonly id: BoardId;
  /** Name shown in the switcher. */
  readonly name: string;
  /** Short line under the name. */
  readonly blurb: string;
  /** The 2 x N header, top to bottom, as the pinout drawing lists it. */
  readonly header?: { readonly L: readonly string[]; readonly R: readonly string[] };
  /** Pins to leave alone (strapping / USB / PSRAM / UART). */
  readonly avoid?: readonly string[];
  /** Lesson ids that run on this board. Undefined = every lesson. */
  readonly lessonIds?: readonly string[];
  /** Per-lesson pin remapping for this board (C3 pin numbers differ). */
  readonly pins?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/** ESP32-C3 SuperMini: the 16-pin board (5V, GND, 3V3, IO0..IO10, TX, RX). */
export const C3_HEADER = {
  L: ["5V", "GND", "3V3", "0", "1", "2", "3", "4"],
  R: ["10", "9", "8", "7", "6", "5", "TX", "RX"],
} as const;

/** What can actually run on a C3 SuperMini (4 MB flash, no PSRAM, no USB OTG, 13 GPIO). */
export const C3_LESSONS = ["00", "01", "02", "M1"] as const;

export const BOARDS: Readonly<Record<BoardId, BoardSpec>> = {
  s3: {
    id: "s3",
    name: "ESP32-S3",
    blurb: "DevKitC-1 · N16R8 · 32 课全开",
  },
  c3: {
    id: "c3",
    name: "ESP32-C3",
    blurb: "SuperMini · 4MB / 无 PSRAM · 4 课",
    header: C3_HEADER,
    avoid: ["2", "8", "9", "TX", "RX"],
    lessonIds: C3_LESSONS,
    // C3 pin numbers differ from the S3 wiring, but every C3 lesson here uses the
    // same GPIOs as its S3 twin (0 / 1 / 2 / 4 / 8 / 9), so no remap is needed yet.
    pins: {},
  },
};

export const DEFAULT_BOARD: BoardId = "s3";

export const isBoardId = (v: string | null | undefined): v is BoardId => v === "s3" || v === "c3";

/** Lessons available on a board, in track order. */
export const lessonOnBoard = (board: BoardSpec, id: string) =>
  !board.lessonIds || board.lessonIds.includes(id);
