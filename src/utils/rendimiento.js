// Detecta dispositivos de gama baja (o con ahorro de datos / animaciones reducidas)
// y activa el "modo ligero": la clase .lite en <html> apaga los efectos más pesados
// (desenfoques de cristal, aurora animada, inclinación 3D) sin cambiar el diseño.
export function activarModoLigero() {
  const nav = typeof navigator !== 'undefined' ? navigator : {}
  const pocosNucleos = (nav.hardwareConcurrency || 8) <= 4
  const pocaMemoria = (nav.deviceMemory || 8) <= 4
  const ahorroDatos = nav.connection?.saveData === true
  const sinAnimaciones = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const ligero = pocosNucleos || pocaMemoria || ahorroDatos || sinAnimaciones
  document.documentElement.classList.toggle('lite', ligero)

  // Pausa la aurora cuando la pestaña no se ve (ahorra batería y CPU)
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('pausado', document.hidden)
  })
  return ligero
}

export const esModoLigero = () => document.documentElement.classList.contains('lite')
