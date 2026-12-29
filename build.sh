#!/bin/sh
# Vercel chạy tệp này để dựng trang TN03.
# 1. Lấy mã nguồn trong kho D-n-y-sinh, đúng phiên bản ghi ở PHIEN_BAN.
# 2. Chép các tệp của bản nâng cấp 26/12/2026 đè lên.
# 3. Vá những chỗ sửa thêm sau đó: vá 1 nằm ngay dưới đây, các bản vá sau là tệp va-2.patch, va-3.patch trong kho này.
# 4. Gom các tệp cần đưa lên web vào thư mục r/tn03/d.
# 5. Dựng giọng đọc (giong.mjs).  6. Gộp tệp cho nhanh (gop.mjs).
set -e

PHIEN_BAN=b91c318c32d8f120e8f2adffc16684db33c0e497
KHO=${KHO:-https://github.com/giakhanh22102004abcd-cmyk/D-n-y-sinh}
GOC=$(pwd)
GOI=$GOC/nang-cap-26-12.tar.gz

if [ ! -f "$GOI" ]; then
  echo "Thiếu tệp nang-cap-26-12.tar.gz. Hãy tải tệp này lên cùng build.sh." >&2
  exit 1
fi

rm -rf r
git init -q r
cd r
git fetch -q --depth=1 "$KHO" "$PHIEN_BAN"
git checkout -q FETCH_HEAD -- tn03
tar -xzf "$GOI"

# Vá 1, ngày 26/12/2026.
# Rê chuột lên nút trong khung 3D: chữ giữ màu trắng, không đổi sang xanh dương.
cat >> tn03/assets/kham-pha.css <<'CSS'
.kpApp .kpGo:hover,.kpNav .main:hover,.kpTop button:hover,.kpAngle button:hover{color:#fff}
button.kpKhac:hover{color:#00574f}
CSS
# Bước 8 lùi góc nhìn để thấy trọn hộp máy. Bước 9 nhấc nhãn "Trung bình" lên khỏi các cột.
sed -i 's/v:\[-\.66,\.17,1180,-84,1086,160\]/v:[-.66,.17,1290,-100,1086,160]/' tn03/assets/kham-pha-nhip.js
sed -i 's/at(396,1100+80\.12\*3\.2,20)/at(380,1100+80.12*3.2+58,20)/' tn03/assets/kham-pha-nhip.js

for v in "$GOC"/va-*.patch; do
  [ -f "$v" ] || continue
  git apply --whitespace=nowarn "$v"
  echo "Đã áp $(basename "$v")"
done

cd tn03
mkdir d
cp -R *.html assets data docs media slides firmware d/

# Tệp nặng như phim và poster không nằm trong bản vá. Thả cả thư mục "them" vào kho thì tệp nào về đúng chỗ tệp đó,
# ví dụ them/media/mot-nhip-ep.mp4 và them/docs/poster.pdf.
if [ -f "$GOC/mot-nhip-ep.mp4" ]; then cp "$GOC/mot-nhip-ep.mp4" d/media/; fi
if [ -d "$GOC/them" ]; then cp -R "$GOC/them/." d/; fi
# Video không trang nào dùng tới thì không đưa lên web.
(cd d/media && rm -f day-di-vat.mp4 gan-m1.mp4 gan-sau-lung.mp4 ep-nom.mp4 ep-nom-r10.mp4)
# Có phim thì đánh dấu để Phòng video hiện phim Một nhịp ép.
if [ -f d/media/mot-nhip-ep.mp4 ]; then sed -i '2s/<html /<html data-phim-nhip /' d/du-an.html; fi

# 5. Giọng đọc: dựng ngay ở đây từ data/loi-ke.json (tám cảnh trang chủ) và data/loi-dem.json (Đếm giúp, Luyện 5 nhịp),
#    dựng một lần rồi cất lại cho các lần sau. Đặt sẵn tệp trong them/media/ke hoặc them/media/dem thì dùng tệp đó.
#    Thiếu tệp nào thì trang chủ tự ẩn nút tiếng, còn Đếm giúp dùng giọng tiếng Việt có sẵn của máy.
if command -v node >/dev/null 2>&1; then
  node "$GOC/giong.mjs" d "$GOC/node_modules/.cache/tn03-giong" || echo "Bỏ qua bước giọng đọc."
fi
if [ "$(ls d/media/ke 2>/dev/null | grep -c '[.]mp3$')" != 8 ]; then sed -i '2s/ data-giong-ke//' d/index.html; fi
if [ "$(ls d/media/dem 2>/dev/null | grep -c '[.]mp3$')" = 23 ]; then sed -i '2s/<html /<html data-giong-dem /' d/bat-dau.html d/du-an.html; fi

# 6. Gộp tệp của trang chủ và trang chi tiết cho nhanh. Không gộp được thì vẫn dùng trang chưa gộp.
if command -v node >/dev/null 2>&1; then
  node "$GOC/gop.mjs" d || echo "Bỏ qua bước gộp tệp."
fi
echo "Đã dựng xong trang TN03."
