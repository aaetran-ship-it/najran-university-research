'use strict';
/* Background music. Off until the visitor turns it on; remembered on this device.
   Music (music.mp3) was composed in code for this site, so there is no licence to clear. */
{
const base = new URL('.', document.currentScript.src), KEY = 'site-sound', OVERLAP = 5, VOL = .42;
let ac, music, buf, timer, on = false, loading;
const btn = document.createElement('button'); btn.id = 'snd'; btn.type = 'button';
const css = document.createElement('style');
css.textContent = `#snd{position:fixed;bottom:16px;inset-inline-start:16px;z-index:7;display:flex;align-items:center;gap:10px;min-height:46px;padding:0 16px;border:0;background:#fff;color:#163a68;font:700 15px/1 Plex,"IBM Plex Sans Arabic",Tahoma,sans-serif;cursor:pointer;box-shadow:0 3px 14px #0005}#snd:hover{background:#ffe9b8}#snd:focus-visible{outline:3px solid #ffcf66;outline-offset:3px}#snd i{display:flex;align-items:center;gap:3px;height:18px}#snd i b{width:3px;height:5px;background:#c8900f;transition:height .3s}#snd[aria-pressed=true] i b:nth-child(1){height:11px}#snd[aria-pressed=true] i b:nth-child(2){height:18px}#snd[aria-pressed=true] i b:nth-child(3){height:8px}#snd[aria-pressed=true] i b:nth-child(4){height:14px}@media(max-width:760px){#snd{width:46px;padding:0;justify-content:center}#snd span{position:absolute;opacity:0;width:1px;height:1px;overflow:hidden}}@media print{#snd{display:none}}`;
const label = t => { btn.innerHTML = '<i aria-hidden="true"><b></b><b></b><b></b><b></b></i><span></span>'; btn.lastChild.textContent = t; btn.setAttribute('aria-pressed', on); };
const save = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };

function ready() {
  if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)();
  music = ac.createGain(); music.gain.value = 0; music.connect(ac.destination);
}
/* the track fades in and out at its ends; starting the next pass early makes one unbroken piece */
function pass(at) {
  const s = ac.createBufferSource(); s.buffer = buf; s.connect(music); s.start(at); const next = at + buf.duration - OVERLAP;
  timer = setInterval(() => { if (ac.currentTime > next - 2) { clearInterval(timer); pass(next); } }, 500);
}
async function start() {
  ready(); on = true; label('إيقاف الصوت'); save('on'); ac.resume();
  if (!buf) { loading ||= fetch(new URL('music.mp3', base)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b));
    try { const b = await loading; if (!buf) { buf = b; pass(ac.currentTime + .05); } } catch (e) { loading = null; on = false; label('تعذر تشغيل الصوت'); return; } }
  if (on) { music.gain.cancelScheduledValues(ac.currentTime); music.gain.setTargetAtTime(VOL, ac.currentTime, .7); }
}
function stop() {
  on = false; label('تشغيل الصوت'); save('off'); if (!ac) return; music.gain.cancelScheduledValues(ac.currentTime); music.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => { if (!on) ac.suspend(); }, 700);
}
btn.onclick = () => on ? stop() : start();
document.addEventListener('visibilitychange', () => { if (ac && on) document.hidden ? ac.suspend() : ac.resume(); });
document.head.append(css); label('تشغيل الصوت'); document.body.append(btn);
/* sound cannot start by itself: for someone who left it on, it returns with their first click or key */
let was; try { was = localStorage.getItem(KEY) === 'on'; } catch (e) {}
if (was) { const go = e => { removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); if (!btn.contains(e.target) && !on) start(); }; addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); }
}
