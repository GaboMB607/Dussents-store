// Corre en <head> antes de pintar: decide el modo de movimiento (sistema o preferencia guardada)
// para que el primer cuadro ya sea el correcto. Va en un módulo de servidor/compartido porque
// una constante exportada desde un archivo "use client" llegaría al servidor como referencia.
export const MOTION_KEY = "ds_motion";

export const MOTION_HEAD_SCRIPT = `(function(){try{var d=document.documentElement,p=localStorage.getItem('${MOTION_KEY}'),s=matchMedia('(prefers-reduced-motion: reduce)').matches;d.dataset.motion=p==='full'?'full':p==='reduced'?'reduced':(s?'reduced':'full');d.dataset.motionPref=p||'system';d.classList.add('js')}catch(e){}})();`;
