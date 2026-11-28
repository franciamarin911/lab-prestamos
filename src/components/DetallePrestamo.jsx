import { CalendarClock, CalendarCheck, Hash, Layers, Pencil, Trash2, Undo2 } from 'lucide-react'
import Modal from './ui/Modal'
import FotoEquipo from './ui/FotoEquipo'
import EstadoBadge from './ui/EstadoBadge'
import { diasDesde, iniciales, tiempoRelativo } from '../utils/formato'

// Separa fecha y hora de un Timestamp de Firestore
const aFecha = (ts) => (ts?.toDate ? ts.toDate() : ts instanceof Date ? ts : null)
const soloFecha = (ts) =>
  aFecha(ts)?.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' }) ?? '—'
const soloHora = (ts) =>
  aFecha(ts)?.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: true }) ?? ''
import { btnPrimario, btnSecundario } from './ui/estilos'

function Dato({ Icono, etiqueta, valor, hora, extra, color = 'text-white' }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
      <p className="flex items-center gap-1.5 text-xs text-slate-400">
        <Icono size={13} /> {etiqueta}
      </p>
      <p className={`mt-1 font-semibold ${color}`}>{valor}</p>
      {hora && <p className="text-sm text-slate-300">{hora}</p>}
      {extra && <p className="text-xs text-slate-500">{extra}</p>}
    </div>
  )
}

// Vista detallada de UN préstamo: estudiante, equipo, fechas, estado
// y los demás préstamos del mismo estudiante (mismo CI).
export default function DetallePrestamo({
  prestamo,
  equipo,
  otros,
  equiposPorId,
  devolviendo,
  onCerrar,
  onVer,
  onDevolver,
  onEditar,
  onEliminar,
}) {
  const pendiente = prestamo.estado === 'Pendiente'
  const dias = diasDesde(prestamo.fechaPrestamo)
  const atrasado = pendiente && dias >= 7
  const pendientesEstudiante = otros.filter((o) => o.estado === 'Pendiente')
  const unidadesFuera = [prestamo, ...otros]
    .filter((o) => o.estado === 'Pendiente')
    .reduce((s, o) => s + (o.cantidad || 0), 0)

  const pie = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button type="button" onClick={onEliminar} className={`${btnSecundario} hover:!border-red-400/40 hover:!text-red-300`}>
        <Trash2 size={16} /> Eliminar
      </button>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onEditar} className={btnSecundario}>
          <Pencil size={16} /> Corregir datos
        </button>
        {pendiente && (
          <button type="button" onClick={onDevolver} disabled={devolviendo} className={btnPrimario}>
            <Undo2 size={16} /> {devolviendo ? 'Devolviendo…' : 'Registrar devolución'}
          </button>
        )}
      </div>
    </div>
  )

  return (
    <Modal titulo="Detalle del préstamo" subtitulo={`Registrado ${tiempoRelativo(prestamo.fechaPrestamo)}`} onCerrar={onCerrar} ancho="max-w-2xl" pie={pie}>
      <div className="space-y-5 px-6 py-5">
        {/* Estudiante */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-linear-to-br from-emerald-500/15 via-sky-500/10 to-violet-500/15 p-5">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-sky-400/20 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-400 to-sky-500 text-lg font-extrabold text-slate-950 shadow-lg shadow-emerald-900/40">
              {iniciales(prestamo.estudiante)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold text-white">{prestamo.estudiante}</p>
              <p className="font-mono text-sm text-slate-300">CI {prestamo.codigoEstudiante}</p>
            </div>
            <EstadoBadge estado={prestamo.estado} />
          </div>
          <p className="relative mt-3 text-xs text-slate-300">
            {unidadesFuera > 0
              ? `Tiene ${unidadesFuera} unidad(es) sin devolver en ${pendientesEstudiante.length + (pendiente ? 1 : 0)} préstamo(s).`
              : 'No tiene equipos pendientes de devolución.'}
          </p>
        </div>

        {/* Equipo prestado */}
        <div className="flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-3">
          <FotoEquipo equipo={equipo} ancho={300} iconSize={28} className="h-24 w-24 shrink-0 rounded-2xl sm:h-28 sm:w-28" />
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wider text-slate-500">Equipo prestado</p>
            <p className="truncate text-base font-semibold text-white">{prestamo.equipoNombre}</p>
            <p className="font-mono text-xs text-slate-500">{equipo?.codigo ?? 'Equipo eliminado del inventario'}</p>
            {equipo && (
              <p className="mt-1 text-xs text-slate-400">
                Stock actual: <span className="text-slate-200">{equipo.stockDisponible} / {equipo.stockTotal}</span> disponibles
              </p>
            )}
          </div>
        </div>

        {/* Datos */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Dato Icono={Layers} etiqueta="Cantidad" valor={`${prestamo.cantidad} u.`} />
          <Dato
            Icono={CalendarClock}
            etiqueta="Prestado"
            valor={soloFecha(prestamo.fechaPrestamo)}
            hora={soloHora(prestamo.fechaPrestamo)}
            extra={tiempoRelativo(prestamo.fechaPrestamo)}
          />
          {pendiente ? (
            <Dato
              Icono={Hash}
              etiqueta="Días fuera"
              valor={`${dias} día(s)`}
              extra={atrasado ? 'Más de una semana' : 'En plazo'}
              color={atrasado ? 'text-amber-300' : 'text-white'}
            />
          ) : (
            <Dato
              Icono={CalendarCheck}
              etiqueta="Devuelto"
              valor={prestamo.fechaDevolucion ? soloFecha(prestamo.fechaDevolucion) : 'Sí'}
              hora={prestamo.fechaDevolucion ? soloHora(prestamo.fechaDevolucion) : undefined}
              extra={prestamo.fechaDevolucion ? tiempoRelativo(prestamo.fechaDevolucion) : undefined}
              color="text-emerald-300"
            />
          )}
          <Dato Icono={Hash} etiqueta="Estado" valor={prestamo.estado} color={pendiente ? 'text-amber-300' : 'text-emerald-300'} />
        </div>

        {/* Otros préstamos del mismo estudiante */}
        <div>
          <p className="mb-2 text-sm font-semibold text-slate-200">
            Otros préstamos de este estudiante <span className="text-slate-500">({otros.length})</span>
          </p>
          {otros.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 px-4 py-5 text-center text-sm text-slate-500">
              Es el único préstamo registrado con este CI.
            </p>
          ) : (
            <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {otros.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => onVer(o.id)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 text-left transition hover:border-emerald-400/30 hover:bg-linear-to-r hover:from-emerald-500/10 hover:to-sky-500/10"
                  >
                    <FotoEquipo equipo={equiposPorId[o.equipoId]} ancho={80} iconSize={14} className="h-10 w-10 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-slate-100">{o.equipoNombre}</p>
                      <p className="text-xs text-slate-500">× {o.cantidad} · {tiempoRelativo(o.fechaPrestamo)}</p>
                    </div>
                    <EstadoBadge estado={o.estado} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  )
}
