/** A summer's day between noon and six, when the sun is what people talk about. */
export const hot = (hour, of = season) => of === 'summer' && hour >= 12 && hour < 18;
// Deciduous street trees only. Keep palms, olives, evergreen oaks and pines green.
export function seasonAt(month,override){
  const names=['winter','spring','summer','autumn'];
  return names.includes(override)?override:names[Math.floor(((month+1)%12)/3)];
}
export const season=seasonAt(new Date().getMonth(),new URLSearchParams(globalThis.location?.search).get('season'));
export function leafTint(code,time,seed){
  if(!'phkstmjlxgGRW'.includes(code)) return null;
  // ginkgos turn a clear gold and hold it into winter; a weeping willow only pales
  if(code==='G' && (time==='autumn' || time==='winter')) return [2.1+seed*.4,1.35,.34];
  if(code==='W') return time==='autumn' || time==='winter' ? [1.25+seed*.2,1.08,.7] : time==='spring' ? [1.01,1.08,.82] : null;
  if(time==='spring') return [1.01,1.08,.82];
  if(time==='autumn') return [1.45+seed*.8,.92-seed*.36,.44];
  if(time==='winter') return [1.24+seed*.46,.74,.56];
  return null;
}
