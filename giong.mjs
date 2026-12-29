// Dựng giọng đọc ngay lúc đóng gói, nên không phải tải tệp tiếng lên kho.
// Trang chủ: data/loi-ke.json ra media/ke/1..8.mp3. Đếm giúp và Luyện 5 nhịp: data/loi-dem.json ra media/dem/<khóa>.mp3.
// Mỗi câu ghi kèm hạt giống. Cùng lời, cùng hạt giống thì lần nào cũng ra đúng giọng đã nghe thử.
// Giọng: mô hình mở Supertonic 3 của Supertone, chạy bằng sherpa-onnx. Dựng xong thì cất lại, lần sau không phải tải mô hình nữa.
// Lỗi ở bước nào cũng chỉ mất tiếng, không hỏng trang: build.sh thấy thiếu tệp thì trang chủ tự ẩn nút tiếng, nút Đếm giúp dùng giọng có sẵn của máy.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MAU = 'sherpa-onnx-supertonic-3-tts-int8-2026-05-11', BAN = '2.0.4', FF = '4.1.0';
const URL_MAU = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/' + MAU + '.tar.bz2';
const SHA_MAU = '82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427';
const [, , a1, a2, a3] = process.argv;

if (a1 !== '--doc') {
  // node giong.mjs <thư mục web> <thư mục cất>
  const d = path.resolve(a1), cat = path.resolve(a2), mo1 = f => fs.existsSync(d + '/data/' + f) ? JSON.parse(fs.readFileSync(d + '/data/' + f, 'utf8')) : null;
  const ke = mo1('loi-ke.json'), dem = mo1('loi-dem.json');
  for (const x of [d + '/media/ke', d + '/media/dem', cat]) fs.mkdirSync(x, {recursive: true});
  const khoa = (L, c) => path.join(cat, createHash('sha256').update(JSON.stringify([MAU, BAN, FF, L.giong, L.buoc, c, 1])).digest('hex').slice(0, 16));
  // mỗi việc: lời, các tệp cất, các tệp đặt vào web. Dãy số đếm đọc một hơi rồi tách thành năm tệp
  const viec = [...(ke?.canh || []).map((c, i) => ({L: ke, c, ten: ['ke/' + (i + 1)]})), ...Object.entries(dem?.cau || {}).map(([k, c]) => ({L: dem, c, ten: (c.tach || [k]).map(x => 'dem/' + x)}))]
    .map(({L, c, ten}) => ({...c, giong: L.giong, buoc: L.buoc, san: ten.map((_, i) => khoa(L, c) + (c.tach ? '-' + (i + 1) : '') + '.mp3'), dich: ten.map(x => d + '/media/' + x + '.mp3')}));
  const co = L => L.every(f => fs.existsSync(f)), dat = v => { if (!co(v.dich) && co(v.san)) v.dich.forEach((f, i) => { if (!fs.existsSync(f)) fs.copyFileSync(v.san[i], f); }); return co(v.dich); };
  const thieu = viec.filter(v => !dat(v));
  if (!thieu.length) { console.log('Giọng đọc: đủ ' + viec.length + ' đoạn, dùng bản đã cất.'); process.exit(0); }
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'giong-')), chay = (l, t, o = {}) => execFileSync(l, t, {stdio: ['ignore', 'pipe', 'pipe'], timeout: 240000, ...o});
  try {
    if (process.env.GIONG_MAU) fs.symlinkSync(process.env.GIONG_MAU, tam + '/' + MAU);
    else {
      chay('curl', ['-fsSL', '--retry', '2', '-o', tam + '/m.tar.bz2', URL_MAU]);
      const h = createHash('sha256').update(fs.readFileSync(tam + '/m.tar.bz2')).digest('hex'); if (h !== SHA_MAU) throw new Error('Tệp mô hình không đúng mã kiểm');
      const mo = [['tar', ['-xjf', tam + '/m.tar.bz2', '-C', tam]], ['bsdtar', ['-xf', tam + '/m.tar.bz2', '-C', tam]], ['python3', ['-c', 'import tarfile,sys;tarfile.open(sys.argv[1]).extractall(sys.argv[2])', tam + '/m.tar.bz2', tam]]];
      let xong = false; for (const [l, t] of mo) { try { chay(l, t); xong = true; break; } catch {} } if (!xong) throw new Error('Không mở được tệp mô hình');
      fs.rmSync(tam + '/m.tar.bz2');
    }
    chay('npm', ['i', '--no-save', '--no-package-lock', '--no-audit', '--no-fund', '--ignore-scripts', '--prefix', tam, 'sherpa-onnx-node@' + BAN, '@ffmpeg-installer/linux-x64@' + FF]);
    const lib = fs.readdirSync(tam + '/node_modules').find(x => /^sherpa-onnx-(linux|darwin|win)/.test(x));
    // dựng xong đoạn nào cất đoạn đó, nên hỏng giữa chừng vẫn dùng được các đoạn đã xong
    let hong = null; try { chay(process.execPath, [fileURLToPath(import.meta.url), '--doc', tam, JSON.stringify(thieu.map(({dich, ...v}) => v))], {env: {...process.env, LD_LIBRARY_PATH: tam + '/node_modules/' + lib}, stdio: ['ignore', 'inherit', 'inherit'], timeout: 600000}); } catch (e) { hong = e; }
    console.log('Giọng đọc: đã dựng ' + thieu.filter(dat).length + '/' + thieu.length + ' đoạn.'); if (hong) throw hong;
  } finally { fs.rmSync(tam, {recursive: true, force: true}); }
} else {
  const tam = a2, V = JSON.parse(a3), D = tam + '/' + MAU + '/', {OfflineTts} = createRequire(tam + '/x.js')('sherpa-onnx-node'), ff = tam + '/node_modules/@ffmpeg-installer/linux-x64/ffmpeg';
  const T = new OfflineTts({model: {supertonic: {durationPredictor: D + 'duration_predictor.int8.onnx', textEncoder: D + 'text_encoder.int8.onnx', vectorEstimator: D + 'vector_estimator.int8.onnx', vocoder: D + 'vocoder.int8.onnx', ttsJson: D + 'tts.json', unicodeIndexer: D + 'unicode_indexer.bin', voiceStyle: D + 'voice.bin'}, numThreads: 2, provider: 'cpu', debug: 0}}), h = T.sampleRate;
  const noi = ([chu, nhanh, hat], c) => T.generate({text: chu, enableExternalBuffer: false, generationConfig: {sid: c.giong, speed: nhanh, numSteps: c.buoc, extra: {lang: 'vi', seed: String(hat)}}}).samples;
  const lang = n => new Float32Array(Math.trunc(h * n)), nang = x => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return x.map(v => v / m * .9); };
  // một câu: bỏ khoảng lặng hai đầu, khoảng lặng giữa câu không quá 0,26 giây
  const doc = (q, c) => {
    const a = noi(q, c);
    let i = 0, j = a.length - 1; while (i < j && Math.abs(a[i]) <= .01) i++; while (j > i && Math.abs(a[j]) <= .01) j--;
    const x = nang(a.slice(Math.max(0, i - Math.trunc(h * .03)), j + Math.trunc(h * .08)));
    const n = Math.trunc(h * .012), im = []; for (let k = 0; k < x.length - n; k += n) { let s = 0; for (let q = k; q < k + n; q++) s += x[q] * x[q]; im.push(Math.sqrt(s / n) < .016); }
    const ra = [];
    for (let k = 0; k < im.length;) {
      let e = k; while (e < im.length && im[e] === im[k]) e++; let s = x.slice(k * n, e * n);
      if (im[k]) { const g = Math.trunc(h * .13); if (k === 0) s = s.slice(-Math.trunc(h * .03)); else if (e === im.length) s = s.slice(0, Math.trunc(h * .07)); else if (s.length > h * .26) { const t = new Float32Array(2 * g); t.set(s.slice(0, g)); t.set(s.slice(-g), g); s = t; } }
      ra.push(s); k = e;
    }
    return ra;
  };
  // dãy số đếm: cắt ở giữa các khoảng lặng dài nhất, mỗi số một đoạn, đầu cuối êm
  const tach = (q, c, so) => {
    const x = nang(noi(q, c)), n = Math.trunc(h * .006), im = [], kh = []; for (let k = 0; k < x.length - n; k += n) { let s = 0; for (let t = k; t < k + n; t++) s += x[t] * x[t]; im.push(Math.sqrt(s / n) < .02); }
    for (let k = 0; k < im.length;) { let e = k; while (e < im.length && im[e] === im[k]) e++; if (im[k] && k > 0 && e < im.length) kh.push([e - k, k, e]); k = e; }
    const moc = [0, ...kh.sort((p, r) => r[0] - p[0]).slice(0, so - 1).sort((p, r) => p[1] - r[1]).map(([, p, r]) => (p + r >> 1) * n), x.length]; if (moc.length !== so + 1) throw new Error('Không tách được dãy số');
    return moc.slice(1).map((e, i) => { let y = x.slice(moc[i], e), p = 0, r = y.length - 1; while (p < r && Math.abs(y[p]) <= .02) p++; while (r > p && Math.abs(y[r]) <= .02) r--; y = y.slice(Math.max(0, p - Math.trunc(h * .02)), r + Math.trunc(h * .05)); const f = Math.trunc(h * .008); for (let k = 0; k < f; k++) y[k] *= k / f; for (let k = 0; k < 3 * f; k++) y[y.length - 1 - k] *= k / (3 * f); return y; });
  };
  const ghi = (P, san, to) => {
    const dai = P.reduce((s, p) => s + p.length, 0), b = Buffer.alloc(44 + dai * 2); let k = 44;
    b.write('RIFF', 0); b.writeUInt32LE(36 + dai * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(h, 24); b.writeUInt32LE(h * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(dai * 2, 40);
    for (const p of P) for (const v of p) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), k); k += 2; }
    const w = tam + '/k.wav', m = tam + '/k.mp3'; fs.writeFileSync(w, b);
    execFileSync(ff, ['-y', '-v', 'error', '-i', w, '-af', 'highpass=f=80,acompressor=threshold=-21dB:ratio=2.6:attack=8:release=120:makeup=3,loudnorm=I=' + to + ':TP=-1.5:LRA=8,aresample=24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', m]);
    fs.copyFileSync(m, san); return dai / h;
  };
  for (const c of V) {
    let t = 0;
    if (c.tach) tach(c.cau[0], c, c.tach.length).forEach((y, i) => { t += ghi([y, lang(.05)], c.san[i], c.to || -15); });
    else { const P = [lang(c.dau ?? .12)]; c.cau.forEach((q, i) => { if (i) P.push(lang(c.nghi)); P.push(...doc(q, c)); }); t = ghi(P, c.san[0], c.to || -15); }
    console.log('  ' + t.toFixed(1).replace('.', ',') + ' giây · ' + c.cau.map(q => q[0]).join(' '));
  }
}
