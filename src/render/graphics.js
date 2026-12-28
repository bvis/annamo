// The experimental choice travels with a test URL, never another visit.
export function graphicsURL(href,native){
  const u=new URL(href);
  if(native) u.searchParams.set('webgpu','1');
  else u.searchParams.delete('webgpu');
  return u;
}

// The original canvas cannot acquire WebGL after getting a GPU context.
// A replacement navigation also drops the failed device and its resources.
export function guardDevice(renderer,reload){
  let pending=false;
  const fail=reason=>{
    if(pending) return;
    pending=true;
    reload(reason);
  };
  renderer.onDeviceLost=fail;
  renderer.backend.device.addEventListener('uncapturederror',event=>fail(event.error));
  return fail;
}

// Animation callbacks run outside boot's promise. A thrown render error
// otherwise leaves the last frame on screen without scheduling another.
export function guardFrame(tick,fail){
  return now=>{
    try { tick(now); }
    catch(error){ fail(error); }
  };
}
