// PeekChip fork: which board the guide is showing (ESP32-S3 or ESP32-C3).
// Stored in the browser like the rest of the progress state; a `?board=c3` URL wins.
import { createPersistentStore, useStore } from "@/lib/storage";
import { type BoardId, BOARDS, DEFAULT_BOARD, type BoardSpec, isBoardId } from "@/domain/board-mode";

const board = createPersistentStore<BoardId>("esp-board", DEFAULT_BOARD);

export const boardStore = {
  get: () => board.get(),
  set: (id: BoardId) => board.set(id),
};

export const useBoardId = (): BoardId => useStore(board);
export const useBoard = (): BoardSpec => BOARDS[useBoardId()];

/** A `?board=` value from the URL, if it names a real board. */
export const boardFromParam = (v: string | null) => (isBoardId(v) ? v : null);
