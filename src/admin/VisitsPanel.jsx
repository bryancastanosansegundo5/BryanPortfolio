const dateTime = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'medium', timeStyle: 'medium' })
const countryNames = new Intl.DisplayNames(['es'], { type: 'region' })
const countryName = (code) => (/^[A-Z]{2}$/.test(code ?? '') ? countryNames.of(code) : '—')

const COLUMNS = [
  ['Fecha y hora (Madrid)', (visit) => dateTime.format(visit.created_at)],
  ['Web', (visit) => visit.site],
  ['Página', (visit) => visit.path],
  ['Procedencia', (visit) => visit.referrer ?? 'Directa o desconocida'],
  ['País', (visit) => countryName(visit.country)],
  ['Dispositivo', (visit) => visit.device],
]
const TOTALS = [['today', 'Hoy'], ['week', 'Últimos 7 días'], ['month', 'Últimos 30 días']]
const button = 'border border-line px-4 py-2 text-xs font-medium hover:border-accent hover:text-accent disabled:opacity-60'

export default function VisitsPanel({ data, busy, onRefresh, onMore, onLogout }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl tracking-tight">Visitas</h1>
        <div className="flex gap-3">
          <button type="button" className={button} onClick={onRefresh} disabled={busy}>Actualizar</button>
          <button type="button" className={button} onClick={onLogout} disabled={busy}>Cerrar sesión</button>
        </div>
      </div>

      <dl className="mt-8 grid gap-3 sm:grid-cols-3">
        {TOTALS.map(([key, label]) => <div key={key} className="border border-line bg-panel/45 p-5"><dt className="text-xs text-muted">{label}</dt><dd className="mt-2 font-display text-4xl">{data.totals[key]}</dd></div>)}
      </dl>

      {data.visits.length === 0 ? <p className="mt-10 text-sm text-muted">Todavía no hay visitas registradas.</p> : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-accent"><tr>{COLUMNS.map(([label]) => <th key={label} className="border-b border-line py-3 pr-4 font-medium">{label}</th>)}</tr></thead>
            <tbody>{data.visits.map((visit) => <tr key={visit.id}>{COLUMNS.map(([label, value]) => <td key={label} className="border-b border-line/60 py-3 pr-4">{value(visit)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {data.next && <button type="button" className={`${button} mt-6`} onClick={onMore} disabled={busy}>Cargar más</button>}

      <p className="mt-12 text-xs leading-relaxed text-muted">
        Son visitas muy probablemente humanas: ningún filtro detecta todos los bots. Para no contar tus visitas, abre una vez en cada navegador{' '}
        <a className="text-accent underline" href="/?no-contar" target="_blank">esta web</a>,{' '}
        <a className="text-accent underline" href="https://bryan-portfolio-pi.vercel.app/?no-contar" target="_blank" rel="noreferrer">la de Vercel</a> y{' '}
        <a className="text-accent underline" href="https://bryancas.qzz.io/?no-contar" target="_blank" rel="noreferrer">bryancas.qzz.io</a>.
      </p>
    </>
  )
}
