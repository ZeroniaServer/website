export function youtubeId(url?: string): string | undefined {
  return url?.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1];
}
