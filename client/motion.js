// Keep ripples out of button contents: several controls replace their icons on click.
const quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentWave;
document.addEventListener('click', event => {
  if (quiet.matches || !Element.prototype.animate || !(event.target instanceof Element)) return;
  const button = event.target.closest('button:enabled, a[data-view], [role="tab"]');
  if (!button || button.getAttribute('aria-disabled') === 'true') return;
  const { left, top, width, height } = button.getBoundingClientRect();
  if (!width || !height) return;
  const x = event.detail ? event.clientX - left : width / 2;
  const y = event.detail ? event.clientY - top : height / 2;
  const radius = Math.min(180, Math.hypot(Math.max(x,width-x), Math.max(y,height-y)));
  const frame = document.createElement('span');
  frame.className = 'ptc-wave';
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, {
    left: left+'px', top: top+'px', width: width+'px', height: height+'px',
    borderRadius: getComputedStyle(button).borderRadius
  });
  const ink = document.createElement('span');
  Object.assign(ink.style, {
    left: (x-radius)+'px', top: (y-radius)+'px',
    width: radius*2+'px', height: radius*2+'px'
  });
  frame.append(ink);
  currentWave?.remove();
  currentWave = frame;
  document.body.append(frame);
  const wave = ink.animate([
    { transform:'scale(.04)', opacity:.36 },
    { transform:'scale(1)', opacity:0 }
  ], { duration:330, easing:'ease-out' });
  wave.onfinish = wave.oncancel = () => {
    frame.remove();
    if (currentWave === frame) currentWave = null;
  };
}, { capture:true, passive:true });
