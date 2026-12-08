import { Link } from 'react-router-dom'
import { homePath, useLang, useT } from '../lib/i18n'

export default function NotFound() {
  const t = useT(), lang = useLang()
  return (
    <main className="mx-auto max-w-read px-4 py-24 text-center">
      <h1 className="mb-3 font-display text-4xl font-semibold">{t('Halaman tidak ditemukan', 'Page not found')}</h1>
      <p className="mb-6 text-soft">{t('Mungkin modulnya belum tersedia atau alamatnya salah ketik.', 'The module may not be available yet, or the address has a typo.')}</p>
      <Link to={homePath(lang)} className="rounded-xl bg-blue px-5 py-3 font-semibold text-bg">{t('Kembali ke daftar modul', 'Back to all modules')}</Link>
    </main>
  )
}
