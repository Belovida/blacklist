import { _L } from './i18n.js';
import * as THREE from 'three';

const LOOKS = [
  ['none', _L('Как есть'), 'none'], ['dusk', _L('Закат'), 'sepia(.28) saturate(1.45) contrast(1.06) hue-rotate(-8deg)'],
  ['neon', _L('Неон'), 'saturate(1.6) contrast(1.12) hue-rotate(10deg)'], ['film', _L('Плёнка'), 'contrast(.94) saturate(.82) sepia(.14) brightness(1.05)'],
  ['mono', _L('Ч/Б'), 'grayscale(1) contrast(1.22)'],
];
/** Free camera around the paused car: drag to orbit, wheel or pinch to zoom, save as PNG. */
export function createPhoto({ $, camera, canvas, target, floor, onSave, onClose }) {
  const S = { on: false, yaw: 0, pitch: .16, dist: 6.4, fov: 46, look: 0, shot: false, mark: true }, pointers = new Map(), at = new THREE.Vector3();
  const bar = $('photo'), pad = $('photo-pad');
  $('ph-looks').replaceChildren(...LOOKS.map(([id, name], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.dataset.look = id; b.onclick = () => { S.look = i; sync(); }; return b; }));
  function sync() {
    [...$('ph-looks').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === S.look)));
    canvas.style.filter = S.on ? LOOKS[S.look][2] : '';
    $('ph-zoom').value = S.dist; $('ph-fov').value = S.fov; $('ph-mark').setAttribute('aria-pressed', String(S.mark));
  }
  pad.onpointerdown = (e) => { pointers.set(e.pointerId, [e.clientX, e.clientY]); pad.setPointerCapture(e.pointerId); };
  pad.onpointermove = (e) => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) { const d = (x, y) => Math.hypot(x - other[0], y - other[1]) || 1; zoom(S.dist * d(...p) / d(e.clientX, e.clientY)); }
    else { S.yaw -= (e.clientX - p[0]) * .006; S.pitch = THREE.MathUtils.clamp(S.pitch + (e.clientY - p[1]) * .004, .01, 1.25); }
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  };
  pad.onpointerup = pad.onpointercancel = (e) => pointers.delete(e.pointerId);
  pad.onwheel = (e) => { e.preventDefault(); zoom(S.dist * (1 + Math.sign(e.deltaY) * .08)); };
  function zoom(v) { S.dist = THREE.MathUtils.clamp(v, 3.2, 18); $('ph-zoom').value = S.dist; }
  $('ph-zoom').oninput = (e) => zoom(+e.target.value);
  $('ph-fov').oninput = (e) => { S.fov = +e.target.value; };
  $('ph-mark').onclick = () => { S.mark = !S.mark; sync(); };
  $('ph-save').onclick = () => { S.shot = true; };
  $('ph-close').onclick = () => close();
  function open(yaw) { S.on = true; S.yaw = yaw; S.pitch = .16; S.dist = innerWidth < innerHeight ? 13 : 6.4; S.fov = 46; bar.hidden = false; sync(); $('ph-save').focus({ preventScroll: true }); }
  function close() { S.on = false; S.shot = false; pointers.clear(); bar.hidden = true; sync(); onClose(); }
  function aim() {
    target(at); const c = Math.cos(S.pitch), x = at.x + Math.sin(S.yaw) * c * S.dist, z = at.z + Math.cos(S.yaw) * c * S.dist;
    camera.position.set(x, Math.max(floor(x) + .35, at.y + .62 + Math.sin(S.pitch) * S.dist), z);
    camera.up.set(0, 1, 0); camera.lookAt(at.x, at.y + .62, at.z);
    if (camera.fov !== S.fov) { camera.fov = S.fov; camera.updateProjectionMatrix(); }
  }
  // Called right after the frame is drawn, while the drawing buffer still holds it.
  function capture() {
    if (!S.shot) return; S.shot = false;
    const w = canvas.width, h = canvas.height, out = document.createElement('canvas'), c = out.getContext('2d'); out.width = w; out.height = h;
    if ('filter' in c) c.filter = LOOKS[S.look][2]; c.drawImage(canvas, 0, 0); if ('filter' in c) c.filter = 'none';
    if (S.mark) { const s = Math.round(Math.max(18, h * .042)); c.font = `italic 900 ${s}px "OWE Display",Arial`; c.textAlign = 'right'; c.textBaseline = 'bottom'; c.shadowColor = '#000b'; c.shadowBlur = s * .3;
      const x = w - s * .8, y = h - s * .6, b = 'DRIVE'; c.fillStyle = '#fff5dc'; c.fillText(b, x, y); const bw = c.measureText(b).width; c.fillStyle = '#ff773c'; c.fillText('OWE', x - bw, y); }
    out.toBlob((blob) => { if (!blob) return; const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = 'owedrive-' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); onSave(); }, 'image/png');
    const f = $('ph-flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }
  return { get on() { return S.on; }, state: S, open, close, aim, capture };
}
