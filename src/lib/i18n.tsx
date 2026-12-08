/**
 * Dua bahasa: Indonesia (default, tanpa prefix) dan Inggris (prefix /en).
 *   id: /            /modul/:slug
 *   en: /en          /en/module/:slug
 */
import { createContext, useCallback, useContext } from 'react'
import { setNumberLang } from './format'

export type Lang = 'id' | 'en'
export const LANGS: Lang[] = ['id', 'en']

const Ctx = createContext<Lang>('id')
export const LangProvider = Ctx.Provider
export const useLang = () => useContext(Ctx)

/** `t('Teks Indonesia', 'English text')` — memilih sesuai bahasa aktif. */
export function useT() {
  const lang = useLang()
  return useCallback(<T,>(id: T, en: T): T => (lang === 'en' ? en : id), [lang])
}

export const langOfPath = (pathname: string): Lang => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'id')

export const homePath = (lang: Lang) => (lang === 'en' ? '/en' : '/')
export const modulePath = (lang: Lang, slug: string) => (lang === 'en' ? `/en/module/${slug}` : `/modul/${slug}`)

/** Padanan halaman yang sama di bahasa lain (hash bagian tetap dibawa). */
export function switchPath(pathname: string, hash: string, to: Lang) {
  const m = pathname.match(/^\/(?:en\/module|modul)\/([^/]+)/)
  return (m ? modulePath(to, m[1]) : homePath(to)) + (m ? hash : '')
}

/** Dipanggil sekali per render App agar fx() memakai pemisah desimal yang benar. */
export function applyLang(lang: Lang) {
  setNumberLang(lang)
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}

export const BRAND: Record<Lang, string> = { id: 'Nala', en: 'Nala' }
const DESC: Record<Lang, string> = {
  id: 'Belajar AI engineering dari nol sampai produksi, interaktif dan gratis: matematika, machine learning, deep learning, LLM, RAG, agents, MLOps.',
  en: 'Learn AI engineering from zero to production, interactive and free: math, machine learning, deep learning, LLMs, RAG, agents, MLOps.',
}
/** Judul tab, meta description, dan tautan hreflang untuk mesin pencari. */
export function setHead(lang: Lang, pathname: string, title?: string) {
  if (typeof document === 'undefined') return
  document.title = title ? `${title} · ${BRAND[lang]}` : BRAND[lang]
  document.querySelector('meta[name="description"]')?.setAttribute('content', DESC[lang])
  for (const l of LANGS) {
    let el = document.head.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${l}"]`)
    if (!el) { el = document.createElement('link'); el.rel = 'alternate'; el.hreflang = l; document.head.appendChild(el) }
    el.href = location.origin + (import.meta.env.BASE_URL.replace(/\/$/, '')) + switchPath(pathname, '', l)
  }
}

const KEY = 'fae-lang'
export const savedLang = (): Lang | null => { try { const v = localStorage.getItem(KEY); return v === 'id' || v === 'en' ? v : null } catch { return null } }
export const saveLang = (l: Lang) => { try { localStorage.setItem(KEY, l) } catch { /* mode privat */ } }
/** Bahasa browser: Indonesia/Melayu → id, selain itu → en. */
export const browserLang = (): Lang => {
  const list = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language]
  return list.some(l => /^(id|ms)\b/i.test(l)) ? 'id' : 'en'
}
