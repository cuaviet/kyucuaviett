/* CHẠM CỬA VIỆT · Tiếng sóng
 * Tạo bằng Web Audio ngay trên máy người xem (không phải bản thu tại Cửa Việt), nên không tải thêm tệp nào.
 * Tiếng ồn hồng đi qua bộ lọc, âm lượng dâng rồi rút theo hai nhịp dài ngắn khác nhau cho giống sóng vỗ bờ.
 */
let context = null, output = null, playing = false;

function pinkNoise(ctx, seconds) {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let a = 0, b = 0, c = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      a = .99765 * a + white * .099046;
      b = .963 * b + white * .2965164;
      c = .57 * c + white * 1.0526913;
      data[i] = (a + b + c + white * .1848) * .11;
    }
    // Nối đầu với cuối cho êm khi lặp lại
    const fade = Math.floor(ctx.sampleRate * .6);
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      data[i] = data[i] * k + data[data.length - fade + i] * (1 - k);
    }
  }
  return buffer;
}

function build() {
  context = new (window.AudioContext || window.webkitAudioContext)();
  output = context.createGain();
  output.gain.value = 0;
  output.connect(context.destination);
  const noise = pinkNoise(context, 9);
  const wave = (period, offset, frequency, q, level, type = 'lowpass') => {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.loopEnd = noise.duration - .6;
    const filter = context.createBiquadFilter();
    filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
    const swell = context.createGain();
    swell.gain.value = level * .5;
    const slow = context.createOscillator(), depth = context.createGain();
    slow.frequency.value = 1 / period;
    depth.gain.value = level * .46;
    slow.connect(depth).connect(swell.gain);
    const sweep = context.createGain();
    sweep.gain.value = frequency * .42;
    slow.connect(sweep).connect(filter.frequency);
    source.connect(filter).connect(swell).connect(output);
    source.start(0, offset);
    slow.start();
  };
  wave(8.6, 0, 520, .4, .9);
  wave(13.4, 3.1, 330, .5, .75);
  wave(6.2, 5.2, 2600, .6, .09, 'bandpass');
}

export async function play(level = .5) {
  if (!context) build();
  await context.resume();
  const now = context.currentTime;
  output.gain.cancelScheduledValues(now);
  output.gain.setTargetAtTime(level, now, .7);
  playing = true;
}
export function stop() {
  if (!context) return;
  output.gain.cancelScheduledValues(context.currentTime);
  output.gain.setTargetAtTime(0, context.currentTime, .35);
  playing = false;
  setTimeout(() => { if (!playing) context.suspend(); }, 1600);
}
export const isPlaying = () => playing;

/* Một giọt nước: âm sin vút lên rất nhanh rồi tắt, có chút vang như rơi xuống mặt sông */
export function drop(pitch = 520, level = .1) {
  if (!context || context.state !== 'running') return;
  const now = context.currentTime;
  for (const [delay, share] of [[0, 1], [.11, .32], [.24, .14]]) {
    const voice = context.createOscillator(), gain = context.createGain(), at = now + delay;
    voice.frequency.setValueAtTime(pitch * .72, at);
    voice.frequency.exponentialRampToValueAtTime(pitch * 1.5, at + .07);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level * share, at + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, at + .42);
    voice.connect(gain).connect(context.destination);
    voice.start(at);
    voice.stop(at + .45);
  }
}
document.addEventListener('visibilitychange', () => {
  if (context && playing) document.hidden ? context.suspend() : context.resume();
});
