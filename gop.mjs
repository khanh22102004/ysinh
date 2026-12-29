// Gộp tệp cho hai trang nặng nhất, để mạng yếu cũng vào nhanh.
//   du-an.html: hơn 80 tệp mã còn 3, hơn 30 tệp kiểu còn 1.   index.html (trang chủ tự chạy): 7 tệp mã còn 1, 4 tệp kiểu còn 1.
// Tên tệp gộp có mã băm nội dung nên trình duyệt giữ lại được (xem vercel.json). Sửa một tệp là tên đổi, không bao giờ dùng nhầm bản cũ.
// Các tệp lẻ vẫn còn nguyên trong thư mục. Có lỗi ở bất kỳ bước nào thì giữ trang chưa gộp.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

const d = process.argv[2];
const doc = f => readFileSync(d + '/' + f, 'utf8').replace(/^\uFEFF/, '');
const ma = t => createHash('sha256').update(t).digest('hex').slice(0, 10);

function gop(trang, ten, itMa, itKieu, CAT) {
  const goc = readFileSync(d + '/' + trang, 'utf8');
  const js = [...goc.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)];
  const css = [...goc.matchAll(/<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?">/g)];
  if (js.length < itMa || css.length < itKieu) throw new Error('Không nhận ra danh sách tệp');

  // Mã: giữ đúng thứ tự cũ, cắt ở những tệp ghi trong CAT. Dấu ; ở đầu để 'use strict' của tệp đầu không áp lên cả gói.
  const goi = [];
  for (const m of js) { if (CAT.includes(m[1]) || !goi.length) goi.push([]); goi.at(-1).push(m[1]); }
  const ghi = [], the = goi.map((L, i) => {
    const t = ';' + L.map(f => '/* ' + f + ' */\n' + doc(f)).join('\n;\n') + '\n';
    new vm.Script(t);   // sai cú pháp hoặc trùng tên thì dừng ở đây
    const n = 'assets/goi-' + ten + (i + 1) + '-' + ma(t) + '.js';
    ghi.push([n, t]);
    return '<script src="' + n + '"></script>';
  }).join('\n');
  const kieu = css.map(m => '/* ' + m[1] + ' */\n' + doc(m[1])).join('\n') + '\n', tenKieu = 'assets/goi-' + ten + ma(kieu) + '.css';
  if (/@import|@charset/.test(kieu)) throw new Error('Tệp kiểu có @import, không gộp được');
  ghi.push([tenKieu, kieu]);

  let s = goc, dau = true;
  for (const m of css) { s = s.replace(m[0], () => dau ? '<link rel="stylesheet" href="' + tenKieu + '">' : ''); dau = false; }
  for (const m of js) s = s.replace(m[0], () => '');
  if (s.split('</body>').length !== 2) throw new Error('Không thấy chỗ đặt gói mã');
  s = s.replace('</body>', () => the + '</body>');

  for (const [n, t] of ghi) writeFileSync(d + '/' + n, t);
  writeFileSync(d + '/assets/goc-' + trang.replace('.html', '') + '.txt', goc);
  writeFileSync(d + '/' + trang, s);
  console.log('Đã gộp ' + trang + ': ' + js.length + ' tệp mã thành ' + goi.length + ', ' + css.length + ' tệp kiểu thành 1.');
}

for (const t of [['du-an.html', '', 40, 10, ['data/day-m1.js', 'assets/anatomy.js', 'assets/head.js']], ['index.html', 'nha-', 6, 3, []]]) {
  try { gop(...t); } catch (e) { console.log('Giữ nguyên ' + t[0] + ': ' + e.message); }
}
