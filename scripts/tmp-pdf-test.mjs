import { getDocumentProxy, extractText } from "unpdf";
import fs from "node:fs";

const file = process.argv[2];
const st = fs.statSync(file);
console.log("dosya:", file, "| boyut MB:", (st.size / 1024 / 1024).toFixed(2));

let ticks = 0;
const timer = setInterval(() => {
  ticks++;
  if (ticks <= 5 || ticks % 10 === 0) console.log("  tick", ticks, "sn - olay döngüsü", ticks === 1 ? "çalışıyor" : "hâlâ canlı");
}, 1000);

const started = Date.now();
try {
  const buf = fs.readFileSync(file);
  const pdf = await getDocumentProxy(new Uint8Array(buf), { verbosity: 0 });
  console.log("getDocument süresi:", ((Date.now() - started) / 1000).toFixed(1), "sn");
  const { text } = await extractText(pdf, { mergePages: true });
  console.log("metin:", String(text).length, "karakter | toplam süre:", ((Date.now() - started) / 1000).toFixed(1), "sn");
} catch (e) {
  console.log("HATA:", e?.message ?? e);
} finally {
  clearInterval(timer);
  console.log("tick toplam:", ticks);
}
