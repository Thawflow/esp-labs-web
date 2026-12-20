import type { QueryClient } from "@tanstack/react-query";
import { usePageTitle } from "@/features/board/use-page-title";
import { trackLessonsQuery } from "@/content/queries";
import { TRACKS } from "@/content/tracks";
import { LabsHome } from "@/features/home/LabsHome";
import { currentLocale } from "@/i18n/i18n";

// "/" and "/lessons": the labs map. Every theme's content chunk is small, so the loader brings
// them all in before the page shows (no row fills in late).
export const homeLoader = (queryClient: QueryClient) => async () => {
  await Promise.all(
    TRACKS.filter((t) => !t.planned).map((t) => queryClient.query(trackLessonsQuery(t.id, currentLocale()))),
  );
  return null;
};

export function HomeRoute() {
  return (
    <>
      {/* The guide's front page: the title search results and shared links show. */}
      <title>{usePageTitle("titles.home")}</title>
      <LabsHome />
    </>
  );
}
