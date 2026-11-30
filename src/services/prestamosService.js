import {
  collection,
  doc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../firebase'
import { calcularEstado } from './equiposService'
import { validarEstudiante, validarCantidad, limpiarEspacios } from '../utils/validaciones'

const prestamosRef = collection(db, 'prestamos')

function reponerStock(equipo, cantidad) {
  const nuevoDisponible = Math.min(equipo.stockDisponible + cantidad, equipo.stockTotal)
  const estado = equipo.estado === 'Mantenimiento' ? 'Mantenimiento' : calcularEstado(nuevoDisponible, false)
  return { stockDisponible: nuevoDisponible, estado }
}

export function suscribirPrestamos(alCambiar, alFallar) {
  const consulta = query(prestamosRef, orderBy('fechaPrestamo', 'desc'))
  return onSnapshot(
    consulta,
    (snapshot) => {
      // Borrado lógico: los préstamos marcados como eliminados no se muestran
      const lista = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))
        .filter((p) => p.eliminado !== true)
      alCambiar(lista)
    },
    alFallar,
  )
}

export async function crearPrestamo(datos) {
  const errorEstudiante = validarEstudiante(datos)
  if (errorEstudiante) throw new Error(errorEstudiante)
  const errorCantidad = validarCantidad(datos.cantidad)
  if (errorCantidad) throw new Error(errorCantidad)
  if (!datos.equipoId) throw new Error('Debes seleccionar un equipo.')
  const cantidad = Number(datos.cantidad)
  const equipoRef = doc(db, 'equipos', datos.equipoId)
  const prestamoRef = doc(prestamosRef)
  await runTransaction(db, async (tx) => {
    const equipoSnap = await tx.get(equipoRef)
    if (!equipoSnap.exists() || equipoSnap.data().eliminado === true) throw new Error('El equipo seleccionado ya no existe.')
    const equipo = equipoSnap.data()
    if (equipo.estado === 'Mantenimiento') throw new Error('El equipo está en mantenimiento y no se puede prestar.')
    if (cantidad > equipo.stockDisponible) throw new Error(`Solo hay ${equipo.stockDisponible} unidad(es) disponible(s) de ${equipo.nombre}.`)
    const nuevoDisponible = equipo.stockDisponible - cantidad
    tx.update(equipoRef, { stockDisponible: nuevoDisponible, estado: calcularEstado(nuevoDisponible, false) })
    tx.set(prestamoRef, {
      estudiante: limpiarEspacios(datos.estudiante),
      codigoEstudiante: String(datos.codigoEstudiante).trim(),
      equipoId: datos.equipoId,
      equipoNombre: equipo.nombre,
      cantidad,
      fechaPrestamo: serverTimestamp(),
      estado: 'Pendiente',
      eliminado: false,
    })
  })
}

export const MAX_EQUIPOS_POR_PRESTAMO = 20

// CREATE (varios): un préstamo separado por cada equipo, todos con el mismo estudiante.
// Una sola transacción: o se registran todos y se descuenta todo el stock, o no se registra ninguno.
export async function crearPrestamosMultiples(datos) {
  const errorEstudiante = validarEstudiante(datos)
  if (errorEstudiante) throw new Error(errorEstudiante)
  const items = datos.items ?? []
  if (items.length === 0) throw new Error('Debes seleccionar al menos un equipo.')
  if (items.length > MAX_EQUIPOS_POR_PRESTAMO)
    throw new Error(`Máximo ${MAX_EQUIPOS_POR_PRESTAMO} equipos por préstamo.`)
  if (new Set(items.map((i) => i.equipoId)).size !== items.length)
    throw new Error('Hay equipos repetidos en la lista.')
  for (const item of items) {
    const err = validarCantidad(item.cantidad)
    if (err) throw new Error(err)
  }

  const estudiante = limpiarEspacios(datos.estudiante)
  const codigoEstudiante = String(datos.codigoEstudiante).trim()

  await runTransaction(db, async (tx) => {
    // 1) Todas las lecturas primero (regla de las transacciones de Firestore)
    const refs = items.map((i) => doc(db, 'equipos', i.equipoId))
    const snaps = await Promise.all(refs.map((r) => tx.get(r)))

    // 2) Validar todo con los datos más recientes de la nube
    snaps.forEach((snap, k) => {
      if (!snap.exists() || snap.data().eliminado === true) throw new Error('Uno de los equipos seleccionados ya no existe.')
      const eq = snap.data()
      const cantidad = Number(items[k].cantidad)
      if (eq.estado === 'Mantenimiento') throw new Error(`${eq.nombre} está en mantenimiento.`)
      if (cantidad > eq.stockDisponible)
        throw new Error(`Solo hay ${eq.stockDisponible} unidad(es) disponible(s) de ${eq.nombre}.`)
    })

    // 3) Escrituras: descontar stock y crear un registro por equipo
    snaps.forEach((snap, k) => {
      const eq = snap.data()
      const cantidad = Number(items[k].cantidad)
      const nuevoDisponible = eq.stockDisponible - cantidad
      tx.update(refs[k], { stockDisponible: nuevoDisponible, estado: calcularEstado(nuevoDisponible, false) })
      tx.set(doc(prestamosRef), {
        estudiante,
        codigoEstudiante,
        equipoId: items[k].equipoId,
        equipoNombre: eq.nombre,
        cantidad,
        fechaPrestamo: serverTimestamp(),
        estado: 'Pendiente',
        eliminado: false,
      })
    })
  })
  return items.length
}

export async function devolverPrestamo(prestamo) {
  const prestamoRef = doc(db, 'prestamos', prestamo.id)
  const equipoRef = doc(db, 'equipos', prestamo.equipoId)
  await runTransaction(db, async (tx) => {
    const prestamoSnap = await tx.get(prestamoRef)
    const equipoSnap = await tx.get(equipoRef)
    if (!prestamoSnap.exists()) throw new Error('El préstamo ya no existe.')
    const actual = prestamoSnap.data()
    if (actual.estado === 'Devuelto') throw new Error('Este préstamo ya fue devuelto.')
    if (equipoSnap.exists()) tx.update(equipoRef, reponerStock(equipoSnap.data(), actual.cantidad))
    tx.update(prestamoRef, { estado: 'Devuelto', fechaDevolucion: serverTimestamp() })
  })
}

export async function actualizarPrestamo(id, datos) {
  const errorEstudiante = validarEstudiante(datos)
  if (errorEstudiante) throw new Error(errorEstudiante)
  await updateDoc(doc(db, 'prestamos', id), {
    estudiante: limpiarEspacios(datos.estudiante),
    codigoEstudiante: String(datos.codigoEstudiante).trim(),
  })
}

// DELETE LÓGICO: el préstamo queda en la BD con eliminado: true (historial).
// Si estaba pendiente, se repone el stock en la misma transacción.
export async function eliminarPrestamo(prestamo) {
  const prestamoRef = doc(db, 'prestamos', prestamo.id)
  const equipoRef = doc(db, 'equipos', prestamo.equipoId)
  await runTransaction(db, async (tx) => {
    const prestamoSnap = await tx.get(prestamoRef)
    const equipoSnap = await tx.get(equipoRef)
    if (!prestamoSnap.exists()) return
    const actual = prestamoSnap.data()
    if (actual.eliminado === true) return
    if (actual.estado === 'Pendiente' && equipoSnap.exists()) tx.update(equipoRef, reponerStock(equipoSnap.data(), actual.cantidad))
    tx.update(prestamoRef, { eliminado: true, fechaEliminacion: serverTimestamp() })
  })
}
