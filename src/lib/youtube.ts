/** Only real YouTube links become an embed. Returns the 11-character video id. */
export function youtubeId(u?: string | null) {
  const m = u?.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/)
  return m ? m[1] : null
}
