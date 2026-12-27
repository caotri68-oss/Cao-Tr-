// Âm thanh tổng hợp bằng WebAudio — không dùng file, không vướng bản quyền.
// Mỗi lần nối là một nốt trong hợp âm đang chơi, nên combo tự thành giai điệu.

const PENTA = [0, 2, 4, 7, 9];
const CHORDS = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]; // C, Am, F, G
// Nhạc riêng từng chương: hợp âm, nhịp, kiểu tiếng
const THEMES = {
  1: { chords: CHORDS, beat: 0.42, lead: 'triangle', up: 0 },
  2: { chords: [[2, 5, 9], [7, 11, 14], [0, 4, 7], [5, 9, 12]], beat: 0.38, lead: 'sine', up: 12 },      // vườn: sáng, cao
  3: { chords: [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]], beat: 0.36, lead: 'square', up: 0, vol: 0.016 }, // cổng: phiêu lưu
  4: { chords: [[0, 4, 11], [5, 9, 16], [9, 12, 19], [7, 11, 14]], beat: 0.5, lead: 'sine', up: 12, echo: true },   // gương: mơ màng
  9: { chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], beat: 0.31, lead: 'triangle', up: 0 },  // vô tận: nhanh
};
const BASE = 261.63;
const hz = semi => BASE * Math.pow(2, semi / 12);

export class Sound {
  constructor() {
    this.ctx = null; this.sfxOn = true; this.musicOn = true;
    this.master = null; this.musicGain = null; this.timer = null; this.step = 0; this.chord = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.0; this.musicGain.connect(this.master);
      if (this.musicOn) this.startMusic();
    } catch (e) { this.ctx = null; }
  }

  tone(freq, dur, { type = 'sine', vol = 0.15, when = 0, attack = 0.005, dest, slide } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dest || this.master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  noise(dur, { vol = 0.12, when = 0, hp = 1500 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = this.ctx.createBufferSource(); s.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = this.ctx.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(this.master); s.start(t0);
  }

  // ---- hiệu ứng ----
  select() { if (this.sfxOn) this.tone(880, 0.08, { type: 'triangle', vol: 0.08 }); }
  wrong() { if (this.sfxOn) this.tone(180, 0.18, { type: 'sine', vol: 0.12, slide: 120 }); }
  match(combo) {
    if (!this.sfxOn) return;
    const ch = CHORDS[this.chord];
    const idx = Math.max(0, combo - 1);
    const pool = [...PENTA.map(p => p), ...PENTA.map(p => p + 12), ...PENTA.map(p => p + 24)];
    // chọn nốt gần với hợp âm hiện tại, leo dần theo combo
    const semi = pool[Math.min(pool.length - 1, idx + 2)] + (ch[0] % 12 === 9 ? -3 : 0);
    this.tone(hz(semi + 12), 0.35, { type: 'triangle', vol: 0.16 });
    this.tone(hz(semi + 24), 0.18, { type: 'sine', vol: 0.06, when: 0.02 });
  }
  crack() { if (this.sfxOn) { this.noise(0.18, { vol: 0.16, hp: 2500 }); this.tone(1400, 0.1, { type: 'square', vol: 0.03 }); } }
  free() { if (this.sfxOn) [0, 4, 7, 12].forEach((s, i) => this.tone(hz(s + 12), 0.25, { type: 'triangle', vol: 0.1, when: i * 0.06 })); }
  clock() { if (this.sfxOn) { this.tone(1975, 0.08, { type: 'square', vol: 0.04 }); this.tone(2637, 0.2, { type: 'sine', vol: 0.08, when: 0.08 }); } }
  skill() { if (this.sfxOn) this.tone(400, 0.4, { type: 'sawtooth', vol: 0.05, slide: 1200 }); }
  splash() { if (this.sfxOn) { this.noise(0.5, { vol: 0.18, hp: 600 }); } }
  grey() { if (this.sfxOn) this.tone(220, 0.6, { type: 'sine', vol: 0.06, slide: 140 }); }
  cleanse() { if (this.sfxOn) this.tone(660, 0.2, { type: 'sine', vol: 0.08, slide: 990 }); }
  win() { if (this.sfxOn) [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => this.tone(hz(s), 0.5, { type: 'triangle', vol: 0.12, when: i * 0.09 })); }
  lose() { if (this.sfxOn) [7, 3, 0].forEach((s, i) => this.tone(hz(s - 12), 0.5, { type: 'sine', vol: 0.12, when: i * 0.18 })); }
  firework(k) { // tiếng nổ bụp + lấp lánh
    if (!this.sfxOn) return;
    this.noise(0.35, { vol: 0.14, hp: 400 });
    [0, 1, 2, 3].forEach(i => this.tone(2200 + Math.random() * 1600, 0.06, { type: 'sine', vol: 0.035, when: 0.12 + i * 0.07 + k * 0.01 }));
  }
  star(i) { if (this.sfxOn) this.tone(hz(12 + [0, 4, 7][i]), 0.3, { type: 'triangle', vol: 0.12 }); }
  bloom(n = 1) { if (this.sfxOn) for (let i = 0; i < Math.min(4, n); i++) this.tone(hz(19 + [0, 3, 7, 12][i]), 0.22, { type: 'sine', vol: 0.09, when: i * 0.07, slide: hz(24 + i * 2) }); }
  gem(n = 1) { if (this.sfxOn) for (let i = 0; i < Math.min(4, n); i++) { this.tone(2093 + i * 260, 0.12, { type: 'triangle', vol: 0.07, when: i * 0.08 }); this.tone(3136 + i * 260, 0.18, { type: 'sine', vol: 0.05, when: i * 0.08 + 0.04 }); } }
  ghost() { if (this.sfxOn) { this.tone(520, 0.3, { type: 'sine', vol: 0.1, slide: 1560 }); this.noise(0.25, { vol: 0.08, hp: 3000, when: 0.05 }); } }
  boing() { if (this.sfxOn) this.tone(300, 0.25, { type: 'sine', vol: 0.12, slide: 700 }); }

  // ---- nhạc nền nhẹ ----
  setMusic(on) {
    this.musicOn = on;
    if (on) this.startMusic(); else this.stopMusic();
  }
  setTheme(k) {
    if (!THEMES[k] || this.theme === k) return;
    this.theme = k; this.chord = 0; this.step = 0;
    if (this.timer) { clearInterval(this.timer); this.timer = null; this.startMusic(); }
  }
  startMusic() {
    if (!this.ctx || this.timer) return;
    this.musicGain.gain.setTargetAtTime(0.55, this.ctx.currentTime, 1.5);
    const th = THEMES[this.theme] || THEMES[1], beat = th.beat, C = th.chords;
    this.timer = setInterval(() => {
      const ch = C[this.chord % C.length];
      const s = this.step % 8;
      if (s === 0) ch.forEach(n => this.tone(hz(n - 12), beat * 7.5, { type: 'sine', vol: 0.035, attack: 0.4, dest: this.musicGain }));
      if (s % 2 === 0 || Math.random() < 0.3) {
        const n = ch[(s / 2 | 0) % 3] + th.up + (Math.random() < 0.3 ? 12 : 0);
        this.tone(hz(n), beat * 1.6, { type: th.lead, vol: th.vol || 0.03, dest: this.musicGain });
        if (th.echo) this.tone(hz(n + 12), beat * 1.2, { type: 'sine', vol: 0.012, when: beat * 0.5, dest: this.musicGain });
      }
      this.step++;
      if (this.step % 8 === 0) this.chord = (this.chord + 1) % C.length;
    }, beat * 1000);
  }
  stopMusic() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.ctx && this.musicGain) this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3);
  }
  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
}
