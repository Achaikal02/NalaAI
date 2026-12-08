import { useT } from '../../lib/i18n'

export default function Footer() {
  const t = useT()
  return (
    <footer className="mt-16 border-t border-line py-10 text-[13.5px] text-mute">
      <div className="mx-auto max-w-[1240px] px-[max(4vw,16px)]">
        {t('Nala · kurikulum AI engineering 12 minggu. Angka di setiap lab dihitung langsung di browser dari rumus yang dibahas; data lab mini-project dan varian gradient descent adalah data sintetis.',
          'Nala · a 12-week AI engineering curriculum. Every number in the labs is computed in your browser from the formulas in the text; the mini-project data and the gradient descent variants use synthetic data.')}
      </div>
    </footer>
  )
}
