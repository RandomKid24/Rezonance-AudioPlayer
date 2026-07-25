import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { useLibraryStore } from "@/stores/library-store";
import { ContentArea } from "@/components/organism/ContentArea";

function LibraryViewPage() {
  const { view } = Route.useParams();
  const tracks = useLibraryStore((s) => s.tracks);
  const albums = useLibraryStore((s) => s.albums);
  const artists = useLibraryStore((s) => s.artists);
  const genres = useLibraryStore((s) => s.genres);
  const favorites = useLibraryStore((s) => s.favorites);
  const recentlyPlayed = useLibraryStore((s) => s.recentlyPlayed);
  const mostPlayed = useLibraryStore((s) => s.mostPlayed);
  const loading = useLibraryStore((s) => s.loading);
  const searchQuery = useLibraryStore((s) => s.searchQuery);
  const searchResults = useLibraryStore((s) => s.searchResults);
  const loadTracks = useLibraryStore((s) => s.loadTracks);
  const loadAlbums = useLibraryStore((s) => s.loadAlbums);
  const loadArtists = useLibraryStore((s) => s.loadArtists);
  const loadGenres = useLibraryStore((s) => s.loadGenres);
  const loadFavorites = useLibraryStore((s) => s.loadFavorites);
  const loadRecentlyPlayed = useLibraryStore((s) => s.loadRecentlyPlayed);
  const loadMostPlayed = useLibraryStore((s) => s.loadMostPlayed);

  useEffect(() => {
    switch (view) {
      case "tracks":
        loadTracks();
        break;
      case "albums":
        loadAlbums();
        loadTracks();
        break;
      case "artists":
        loadArtists();
        loadTracks();
        break;
      case "genres":
        loadGenres();
        loadTracks();
        break;
      case "favorites":
        loadFavorites();
        break;
      case "recently-played":
        loadRecentlyPlayed();
        break;
      case "most-played":
        loadMostPlayed();
        break;
    }
  }, [
    view,
    loadTracks,
    loadAlbums,
    loadArtists,
    loadGenres,
    loadFavorites,
    loadRecentlyPlayed,
    loadMostPlayed,
  ]);

  const displayTracks = searchQuery
    ? searchResults
    : (() => {
        switch (view) {
          case "tracks":
            return tracks;
          case "favorites":
            return favorites;
          case "recently-played":
            return recentlyPlayed;
          case "most-played":
            return mostPlayed;
          default:
            return tracks;
        }
      })();

  return (
    <ContentArea
      view={view}
      tracks={displayTracks}
      albums={albums}
      artists={artists}
      genres={genres}
      loading={loading}
    />
  );
}

export const Route = createFileRoute("/library/$view")({
  beforeLoad: ({ params }) => {
    const validViews = [
      "tracks",
      "albums",
      "artists",
      "genres",
      "favorites",
      "recently-played",
      "most-played",
    ];
    if (!validViews.includes(params.view)) {
      throw redirect({ to: "/library/$view", params: { view: "tracks" } });
    }
  },
  component: LibraryViewPage,
});
