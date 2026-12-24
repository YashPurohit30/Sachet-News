/** Only real X / Twitter post links become an embed. Returns the numeric post id and a clean link (no ?s=20 tracking). */
export function tweetRef(u?: string | null) {
  const m = u?.trim().match(/^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w{1,15})\/status(?:es)?\/(\d{5,25})(?:[/?#].*)?$/i)
  return m ? { id: m[2], user: m[1], url: `https://twitter.com/${m[1]}/status/${m[2]}` } : null
}
