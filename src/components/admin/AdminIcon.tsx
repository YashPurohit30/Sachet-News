// Small admin icon (top of the sidebar / breadcrumbs): the site's app icon (white S + red triangle on navy).
export default function AdminIcon() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.png" alt="Sachet Today" width={28} height={28} style={{ borderRadius: 6, display: 'block' }} />
}
