
import { authHeader, request } from "./api";
import { withReAuth } from "./auth";
import { TrackType } from "../data/tracks";

type TrackApiType = {
  _id: number;
  name: string;
  author: string;
  release_date: string;
  genre: string[];
  duration_in_seconds: number;
  album: string;
  logo: string | null;
  track_file: string;
  stared_user: unknown[];
};

type SelectionApiType = {
  _id: number;
  name: string;
  items: (number | TrackApiType)[];
};

type TracksResponse = TrackApiType[] | { data: TrackApiType[] };
type SelectionResponse = SelectionApiType | { data: SelectionApiType };

const formatTime = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

const mapTrack = (track: TrackApiType): TrackType => ({
  id: track._id,
  title: track.name,
  author: track.author,
  album: track.album,
  time: formatTime(track.duration_in_seconds),
  genre: track.genre,
  release_date: track.release_date,
  track_file: track.track_file,
});

const getTrackList = async (
  path: string,
  options: RequestInit = {},
): Promise<TrackType[]> => {
  const json = (await request(path, options)) as TracksResponse;
  const tracks = Array.isArray(json) ? json : json.data;

  return tracks.map(mapTrack);
};

export const getTracks = (): Promise<TrackType[]> =>
  getTrackList("/catalog/track/all/");

export const getSelection = async (
  id: string,
): Promise<{ name: string; tracks: TrackType[] }> => {
  const json = (await request(
    `/catalog/selection/${id}/`,
  )) as SelectionResponse;

  const selection = "data" in json ? json.data : json;
  const items = selection.items;

  if (items.length === 0) {
    return {
      name: selection.name,
      tracks: [],
    };
  }

  const hasTrackObjects = items.every(
    (item) => typeof item === "object" && item !== null,
  );

  if (hasTrackObjects) {
    return {
      name: selection.name,
      tracks: (items as TrackApiType[]).map(mapTrack),
    };
  }

  const ids = items as number[];
  const allTracks = await getTracks();

  return {
    name: selection.name,
    tracks: allTracks.filter((track) => ids.includes(track.id)),
  };
};

export const getFavorites = (): Promise<TrackType[]> =>
  withReAuth((access) =>
    getTrackList("/catalog/track/favorite/all/", {
      headers: authHeader(access),
    }),
  );

export const addFavorite = (id: number): Promise<void> =>
  withReAuth(async (access) => {
    await request(`/catalog/track/${id}/favorite/`, {
      method: "POST",
      headers: authHeader(access),
    });
  });

export const removeFavorite = (id: number): Promise<void> =>
  withReAuth(async (access) => {
    await request(`/catalog/track/${id}/favorite/`, {
      method: "DELETE",
      headers: authHeader(access),
    });
  });
