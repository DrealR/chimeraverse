export function castOrder(a,b){
 return (b.featured??0)-(a.featured??0)||a.lod-b.lod||a.distance-b.distance
}
