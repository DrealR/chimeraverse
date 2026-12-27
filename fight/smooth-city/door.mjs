// A browser can draw the first roofs and rooms with just WebGL2. A worker
// gives the town its finer finish. Keep the old host route when it has
// neither facility, and honour the explicit visit to the block town.
export function offersTown(training,search='',host=globalThis){
  return !training&&!/[?&]city=blocks\b/.test(search)&&
    (typeof host.WebGL2RenderingContext==='function'||typeof host.Worker==='function')
}
