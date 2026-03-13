/**
 * Spotify Web API — busca episódios de podcast sobre o caso.
 * Prioriza: recentes e longos.
 * Requer SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET no .env.
 */

export interface SpotifyEpisode {
  url: string;
  title: string;
  showName: string;
  durationMs: number;
  durationFormatted: string;
  releaseDate: string;
}

const SPOTIFY_TOKEN = "https://accounts.spotify.com/api/token";
const SPOTIFY_SEARCH = "https://api.spotify.com/v1/search";

async function getAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  try {
    const res = await fetch(SPOTIFY_TOKEN, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}min`;
  }
  return `${m}min${s ? ` ${s}s` : ""}`;
}

/**
 * Busca episódios de podcast no Spotify sobre o caso. Ordena por data (recentes) e duração (longos primeiro).
 */
export async function searchCasePodcasts(
  nomeCaso: string,
  maxResults: number = 10
): Promise<SpotifyEpisode[]> {
  const token = await getAccessToken();
  if (!token) return [];

  const query = encodeURIComponent(`${nomeCaso} UFO Brasil`);
  try {
    const res = await fetch(
      `${SPOTIFY_SEARCH}?q=${query}&type=episode&limit=${Math.min(maxResults, 10)}&market=BR`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      episodes?: {
        items?: {
          id: string;
          name: string;
          duration_ms: number;
          release_date: string;
          external_urls: { spotify: string };
          show: { name: string };
        }[];
      };
    };
    const items = data.episodes?.items ?? [];
    const episodes: SpotifyEpisode[] = items.map((ep) => ({
      url: ep.external_urls.spotify,
      title: ep.name,
      showName: ep.show.name,
      durationMs: ep.duration_ms,
      durationFormatted: formatDuration(ep.duration_ms),
      releaseDate: ep.release_date,
    }));

    episodes.sort((a, b) => {
      const dateCmp = new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
      if (dateCmp !== 0) return dateCmp;
      return b.durationMs - a.durationMs;
    });

    return episodes.slice(0, maxResults);
  } catch {
    return [];
  }
}
