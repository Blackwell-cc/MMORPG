#!/usr/bin/env bash
# (G17.61 แชมป์ 31 ธ.ค. 2026) ออกรุ่นใหม่บนเครื่องเช่า · รันด้วยผู้ใช้ upclass
#   release.sh build <ref>         สร้างรุ่นที่ /srv/upclass/releases/<ref> (ใช้เวลาราว 1 นาที เกมยังเปิดอยู่)
#   release.sh rehearse <ref>      ซ้อมบนสำเนาเซฟ พอร์ตสำรอง
#   release.sh announce <ref> [นาที]   บอกผู้เล่นในเกม (ตั้งต้น 5 นาที) พร้อมรายการของรุ่นใหม่
#   release.sh go <ref>            สำรอง ปิด เปิดรุ่นใหม่ (มีผู้เล่นอยู่ได้เมื่อประกาศครบเวลา) พลาด = ถอยกลับเอง
#   release.sh back <ref เดิม>     ถอยกลับไปรุ่นที่มีโฟลเดอร์อยู่แล้ว
#   release.sh holds <ref>         ดูว่ารุ่นนี้มีของรุ่นที่เปิดอยู่ครบไหม (announce และ go ตรวจเองทุกครั้ง)
#   release.sh status              รุ่น ผู้เล่น ที่ว่าง
# ไม่มีที่อยู่เครื่อง ชื่อเว็บ หรือรหัสในไฟล์นี้: อ่านจาก /srv/upclass/account.env
set -euo pipefail
B=/srv/upclass; ENV=$B/account.env; T=$B/tmp/beta; STATE=$HOME/.upclass/online-state.json
port=$(grep -E '^PORT=' $ENV | cut -d= -f2)
live=$(node -p "try{JSON.parse(require('fs').readFileSync('$STATE','utf8')).folder}catch{''}")
pid=$(ss -H -ltnp "sport = :$port" | grep -oE 'pid=[0-9]+' | head -1 | cut -d= -f2 || true)
dir=$B/releases/${2:-}
# (G17.71) รุ่นใหม่ต้องมีทุกอย่างของรุ่นที่เปิดอยู่ ไม่งั้นของที่ผู้เล่นได้ไปแล้วหาย · ถอยรุ่นใช้ back เท่านั้น
holds(){ git -C "$dir" merge-base --is-ancestor "$(git -C "$live" rev-parse HEAD)" HEAD || { echo "หยุด: รุ่น $2 ยังไม่มีของรุ่นที่เปิดอยู่ $(basename "$live") · รวม main แล้วสร้างใหม่ก่อน"; exit 3; }; }
need(){ [ -n "${2:-}" ] || { echo "ใส่รุ่น: release.sh $1 <ref>"; exit 2; }; }
# สร้างและซ้อมบนแกนเดียว ความสำคัญต่ำสุด: เดิมเกมที่มีผู้เล่นสะดุดได้ถึง 0.16 วินาทีระหว่าง build (31 ธ.ค. 2026)
up(){ local root=$1; shift; cd "$root"; taskset -c 1 ionice -c 3 nice -n 19 node tools/beta-update.mjs "$@" --env $ENV --tmp $T; }
case "${1:-}" in
  build) need "$@"; cd $B/repo; git -c maintenance.auto=false fetch -q origin; git checkout -q -f --detach origin/main; up $B/repo build --new "$dir" --ref "$2" ;;
  rehearse) need "$@"; up "$dir" rehearse --new "$dir" --old "$live" --spare-port 2905 ;;
  holds) need "$@"; holds "$@"; echo "รุ่น $2 มีของรุ่นที่เปิดอยู่ครบ" ;;
  announce) need "$@"; holds "$@"; cd "$live"; node tools/beta-update.mjs announce --minutes "${3:-5}" --news "$dir" ;;
  go) need "$@"; holds "$@"; cd "$dir"; node tools/beta-update.mjs go --new "$dir" --old "$live" --env $ENV --tmp $T --pid "$pid" --announced ;;
  back) need "$@"; cd "$live"; node tools/beta-update.mjs rollback --new "$live" --old "$dir" --env $ENV --tmp $T
        cd "$dir"; node tools/beta-update.mjs remember --new "$dir" --env $ENV --tmp $T ;;
  status) curl -s -m 5 "http://127.0.0.1:$port/health" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const h=JSON.parse(s);console.log("รุ่น",h.version,"· ผู้เล่น",h.players,"· เปิดมา",Math.round(h.uptimeSec/60),"นาที")}catch{console.log("เกมไม่ตอบ")}})'
          echo "โฟลเดอร์ $live"; df -h --output=avail / | tail -1; free -h | awk '/^Mem/{print "แรมว่าง " $7}'; ls -t $B/backups | head -2 ;;
  *) sed -n '2,11p' "$0"; exit 2 ;;
esac
