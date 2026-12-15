export type ParsedVideoItem = {
  videoId: string;
  url: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  published: string;
  thumbnail: string;
  keyword: string;
};

export function extractVideoId(urlOrId: string): string {
  const trimmed = urlOrId.trim();
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  if (match) return match[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  return "";
}

export function parseTxtFile(content: string, filename: string): ParsedVideoItem[] {
  const lines = content.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
  const items: ParsedVideoItem[] = [];
  for (const line of lines) {
    const videoId = extractVideoId(line);
    if (videoId) {
      items.push({
        videoId,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        title: "",
        channel: "",
        duration: "",
        views: "",
        published: "",
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        keyword: filename,
      });
    }
  }
  return items;
}

export function parseCsvFile(content: string, filename: string): ParsedVideoItem[] {
  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  // Parse header
  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const urlIdx = header.findIndex((h) => h.includes("url") || h.includes("link"));
  const idIdx = header.findIndex((h) => h.includes("video_id") || h.includes("videoid") || h.includes("id"));
  const titleIdx = header.findIndex((h) => h.includes("title"));
  const channelIdx = header.findIndex((h) => h.includes("channel"));
  const durIdx = header.findIndex((h) => h.includes("duration"));
  const viewsIdx = header.findIndex((h) => h.includes("views"));
  const pubIdx = header.findIndex((h) => h.includes("published"));
  const keyIdx = header.findIndex((h) => h.includes("keyword"));

  const items: ParsedVideoItem[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length === 0) continue;
    const rawUrl = urlIdx >= 0 ? cols[urlIdx] : "";
    const rawId = idIdx >= 0 ? cols[idIdx] : "";
    const videoId = extractVideoId(rawUrl) || extractVideoId(rawId);
    if (!videoId && !rawUrl) continue;

    items.push({
      videoId: videoId || rawId,
      url: rawUrl || `https://www.youtube.com/watch?v=${videoId}`,
      title: titleIdx >= 0 ? cols[titleIdx] : "",
      channel: channelIdx >= 0 ? cols[channelIdx] : "",
      duration: durIdx >= 0 ? cols[durIdx] : "",
      views: viewsIdx >= 0 ? cols[viewsIdx] : "",
      published: pubIdx >= 0 ? cols[pubIdx] : "",
      thumbnail: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "",
      keyword: keyIdx >= 0 && cols[keyIdx] ? cols[keyIdx] : filename,
    });
  }
  return items;
}

function parseCsvLine(line: string): string[] {
  const res: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === "," && !inQuotes) {
      res.push(cur.trim());
      cur = "";
    } else {
      cur += c;
    }
  }
  res.push(cur.trim());
  return res;
}

export function parseJsonFile(content: string, filename: string): ParsedVideoItem[] {
  try {
    const data = JSON.parse(content);
    const arr = Array.isArray(data) ? data : data.videos || data.items || [];
    return arr.map((item: any) => {
      if (typeof item === "string") {
        const videoId = extractVideoId(item);
        return {
          videoId,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          title: "",
          channel: "",
          duration: "",
          views: "",
          published: "",
          thumbnail: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "",
          keyword: filename,
        };
      }
      const videoId = item.videoId || extractVideoId(item.url || "");
      return {
        videoId: videoId || "",
        url: item.url || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : ""),
        title: item.title || "",
        channel: item.channel || "",
        duration: item.duration || "",
        views: item.views || "",
        published: item.published || "",
        thumbnail: item.thumbnail || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : ""),
        keyword: item.keyword || filename,
      };
    });
  } catch {
    return [];
  }
}

