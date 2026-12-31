// What the clock game needs from the browser: a bell, a screen that stays on,
// and the two moments that arrive without anybody tapping.
const key = 'omoi-for-us:bell';
export let bellOn = true;
try { bellOn = sessionStorage.getItem(key) !== 'off'; } catch { /* Start with the bell on. */ }

export function setBell(app, on) {
  bellOn = on;
  try { sessionStorage.setItem(key, on ? 'on' : 'off'); } catch { /* Keep the in-memory value. */ }
  for (const button of app.querySelectorAll('[data-bell]')) {
    button.setAttribute('aria-pressed', String((button.dataset.bell === 'on') === on));
  }
}

// Sound is only allowed after a tap on this page, so call this from one.
let audio;
export function prepareBell() {
  if (!bellOn) return;
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { /* The screen still shows the bell. */ }
}

export function ringBell() {
  if (!bellOn || audio?.state !== 'running') return;
  const start = audio.currentTime;
  // A wall clock: a low note with a few uneven partials that fade sooner.
  for (const [ratio, level, seconds] of [[1, .3, 2.8], [2.01, .18, 1.9], [2.98, .1, 1.1], [5.4, .05, .5]]) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = 233 * ratio;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(level, start + .008);
    volume.gain.exponentialRampToValueAtTime(.0001, start + seconds);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + seconds);
  }
}

// Many phones lock after thirty seconds without a touch.
let lock = null;
let wanted = false;
async function keepAwake(on) {
  wanted = on;
  if (!on) {
    lock?.release().catch(() => {});
    lock = null;
    return;
  }
  if (lock && !lock.released) return;
  try {
    lock = await navigator.wakeLock?.request('screen') ?? null;
    if (!wanted) keepAwake(false);
  } catch { /* Low power mode can refuse. The game goes on. */ }
}

// Call after every render. `clock` is null unless one is running.
let timer = 0;
export function watchClock(app, clock, { onStart, onBell }) {
  clearTimeout(timer);
  keepAwake(Boolean(clock));
  if (!clock) return;
  if (!clock.startsIn) {
    timer = setTimeout(onBell, clock.bellIn);
    return;
  }
  const start = performance.now() + clock.startsIn;
  const step = () => {
    const left = start - performance.now();
    if (left <= 0) return onStart();
    const count = app.querySelector('[data-countdown]');
    if (count) count.textContent = Math.ceil(left / 1000);
    timer = setTimeout(step, left % 1000 || 1000);
  };
  step();
}
