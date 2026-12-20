import { useQueries } from "@tanstack/react-query";
import { trackLessonsQuery } from "@/content/queries";
import { TRACKS } from "@/content/tracks";
import { lessonOnBoard } from "@/domain/board-mode";
import type { LessonEntry } from "@/domain/lesson";
import type { Track } from "@/domain/track";
import { useBoard } from "@/features/board/board-store";
import { useLocale } from "@/i18n/use-locale";

export interface TrackContent {
  readonly track: Track;
  /** Undefined while that track's chunk is still loading. */
  readonly lessons?: readonly LessonEntry[];
}

/**
 * Every track with its lessons. Each track's content is one small chunk; the ones not on screen
 * load in the background, so a row fills in a moment after the page appears.
 */
export function useTracks(): TrackContent[] {
  const locale = useLocale();
  const board = useBoard();
  const results = useQueries({ queries: TRACKS.map((t) => trackLessonsQuery(t.id, locale)) });
  // Fork: on a board that does not run every lesson (ESP32-C3), drop the lessons it
  // cannot run. Tracks left empty disappear from the map (see filterTracks below).
  return TRACKS.map((track, i) => ({
    track,
    lessons: results[i]?.data?.filter((l) => lessonOnBoard(board, l.id)),
  }));
}

/** Drop tracks that have no lesson left on this board. */
export const nonEmptyTracks = (tracks: TrackContent[]): TrackContent[] =>
  tracks.filter((t) => !t.lessons || t.lessons.length > 0);
