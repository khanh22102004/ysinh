#!/bin/sh
# Vercel chạy tệp này để dựng trang TN03.
# 1. Lấy mã nguồn trong kho D-n-y-sinh, đúng phiên bản ghi ở PHIEN_BAN.
# 2. Chép các tệp của bản nâng cấp 26/12/2026 đè lên.
# 3. Gom các tệp cần đưa lên web vào thư mục r/tn03/d.
set -e

PHIEN_BAN=b91c318c32d8f120e8f2adffc16684db33c0e497
KHO=${KHO:-https://github.com/giakhanh22102004abcd-cmyk/D-n-y-sinh}
GOI=$(pwd)/nang-cap-26-12.tar.gz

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

cd tn03
mkdir d
cp -R *.html assets data docs media slides firmware d/
echo "Đã dựng xong trang TN03, bản nâng cấp 26/12/2026."
