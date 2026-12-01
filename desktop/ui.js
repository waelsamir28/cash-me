/**
 * Welcome tour + second splash for CASH ME.
 *
 * The tour is rendered as a self-contained HTML page (no bundler, no network):
 * every illustration lives in `tour/` next to the packaged resources. All
 * Arabic is drawn by Chromium so the shaping is always correct.
 */
const fs = require("fs");
const path = require("path");

const TOUR_STEPS = [
  {
    file: "1-pos.png",
    badge: "١ من ٥",
    title: "شاشة البيع — أسرع كاشير في مصر",
    text: "اضغط على الصنف أو اقرأ الباركود، والفاتورة تُحسب في نفس اللحظة. إجمالي واضح، خصم سريع، وإتمام البيع بمفتاح F9.",
    points: ["بحث فوري بالباركود أو الاسم", "أصناف وتصنيفات غير محدودة", "دفع كاش / فيزا / تقسيط"],
  },
  {
    file: "2-invoices.png",
    badge: "٢ من ٥",
    title: "فواتير بشعارك وثلاثة قوالب",
    text: "فاتورة حرارية 80mm أو ورقة A4، ببيانات متجرك وشعارك، ومشاركة على واتساب أو طباعة مباشرة بضغطة واحدة.",
    points: ["قالب حراري، A4، ومبسط", "رقم ضريبي وبيانات المتجر", "حفظ PDF وإرسال واتساب"],
  },
  {
    file: "3-reports.png",
    badge: "٣ من ٥",
    title: "تعرف أرباحك لحظة بلحظة",
    text: "مبيعات اليوم، الأرباح، والأصناف التي أوشكت على النفاد — كل ذلك في لوحة واحدة مع تقارير يومية وشهرية جاهزة للطباعة.",
    points: ["مبيعات وأرباح اليوم والشهر", "تنبيه الأصناف منخفضة المخزون", "تقارير قابلة للطباعة والتصدير"],
  },
  {
    file: "4-backup.png",
    badge: "٤ من ٥",
    title: "بياناتك في أمان — دايماً",
    text: "نسخة احتياطية بضغطة واحدة، واستعادة كاملة في ثوانٍ. البرنامج يعمل بدون إنترنت، وكل بياناتك محفوظة على جهازك.",
    points: ["نسخ احتياطي واستعادة", "يعمل بدون إنترنت", "نسخة احتياطية تلقائية قبل التحديث"],
  },
  {
    file: "5-start.png",
    badge: "٥ من ٥",
    title: "كل شيء جاهز — لنبدأ العمل",
    text: "اضغط «ابدأ» ثم أنشئ حساب المالك (اسم المتجر وكلمة المرور) لتفتح شاشة البيع فوراً في وضع ملء الشاشة.",
    points: ["إنشاء حساب المالك في خطوة واحدة", "البرنامج يفتح ملء الشاشة", "الدعم الفني: 01222355769"],
    last: true,
  },
];

function fileUrl(target) {
  return "file://" + target.replace(/\\/g, "/").replace(/#/g, "%23").replace(/\?/g, "%3F");
}

function exists(target) {
  try {
    return !!target && fs.existsSync(target);
  } catch {
    return false;
  }
}

/** Locate a tour asset in dev (`desktop/tour`) or inside the packaged resources. */
function tourAsset(name, fallbackDirs) {
  const candidates = [];
  if (process.resourcesPath) candidates.push(path.join(process.resourcesPath, "tour", name));
  candidates.push(path.join(__dirname, "tour", name));
  for (const dir of fallbackDirs || []) candidates.push(path.join(dir, name));
  return candidates.find(exists) || "";
}

function escapeHtml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * @param {number} index current step (0-based)
 * @param {{logo:string}} options
 */
function tourHtml(index, options = {}) {
  const step = TOUR_STEPS[Math.max(0, Math.min(TOUR_STEPS.length - 1, index))];
  const image = tourAsset(step.file);
  const logo = options.logo ? fileUrl(options.logo) : "";
  const dots = TOUR_STEPS.map((_, i) => `<i class="${i === index ? "on" : ""}"></i>`).join("");
  const points = step.points.map((point) => `<li>${escapeHtml(point)}</li>`).join("");
  const nextLabel = step.last ? "ابدأ" : "التالي";
  const nextTarget = step.last ? "start" : "next";

  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>
  :root{color-scheme:dark}
  *{margin:0;padding:0;box-sizing:border-box}
  body{height:100vh;overflow:hidden;font-family:"Segoe UI",Tahoma,Arial,sans-serif;
    background:radial-gradient(120% 120% at 85% -10%,#1e293b,#0b1220 65%);color:#e8eef6;
    -webkit-app-region:drag;user-select:none}
  .wrap{height:100vh;display:grid;grid-template-rows:auto 1fr auto;padding:18px 22px}
  header{display:flex;align-items:center;gap:10px;-webkit-app-region:drag}
  header img{width:34px;height:34px;object-fit:contain;background:#fff;border-radius:9px;padding:3px}
  header b{font-size:15px;letter-spacing:.6px}
  header .ver{font-size:10.5px;color:#8ba0bb;margin-inline-start:2px}
  header .close{margin-inline-start:auto;-webkit-app-region:no-drag;width:30px;height:30px;border:0;border-radius:8px;
    background:rgba(148,163,184,.14);color:#cbd5e1;font-size:15px;cursor:pointer}
  header .close:hover{background:#b91c1c;color:#fff}
  main{display:grid;grid-template-rows:1fr auto;gap:12px;min-height:0}
  .shot{position:relative;border-radius:16px;overflow:hidden;background:#0f172a;
    box-shadow:0 24px 60px rgba(0,0,0,.55);border:1px solid rgba(148,163,184,.18)}
  .shot img{width:100%;height:100%;object-fit:cover;display:block;animation:fade .45s ease}
  .shot .badge{position:absolute;top:12px;inset-inline-start:12px;background:rgba(234,88,12,.9);
    color:#fff;font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px}
  @keyframes fade{from{opacity:.15;transform:scale(1.02)}to{opacity:1;transform:none}}
  .copy{padding:0 4px}
  .copy h1{font-size:19px;margin-bottom:5px}
  .copy p{font-size:12.5px;line-height:1.85;color:#a8bcd6;max-width:820px}
  .copy ul{list-style:none;display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
  .copy li{font-size:11px;color:#dbe6f3;background:rgba(148,163,184,.13);
    border:1px solid rgba(148,163,184,.18);border-radius:999px;padding:4px 10px}
  .copy li::before{content:"✔ ";color:#fb923c}
  footer{display:flex;align-items:center;gap:12px;margin-top:12px}
  .dots{display:flex;gap:6px}
  .dots i{width:7px;height:7px;border-radius:50%;background:rgba(148,163,184,.35)}
  .dots i.on{width:20px;border-radius:99px;background:#ea580c}
  .sign{font-size:10.5px;color:#7c8ca3}
  .buttons{margin-inline-start:auto;display:flex;gap:8px;-webkit-app-region:no-drag}
  button{font-family:inherit}
  .skip{height:36px;padding:0 14px;border:1px solid rgba(148,163,184,.28);background:transparent;
    color:#cbd5e1;border-radius:9px;font-size:11.5px;cursor:pointer}
  .skip:hover{background:rgba(148,163,184,.14)}
  .next{height:36px;padding:0 22px;border:0;border-radius:9px;background:#ea580c;color:#fff;
    font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 10px 22px rgba(234,88,12,.35)}
  .next:hover{background:#c2410c}
</style></head>
<body><div class="wrap">
  <header>
    ${logo ? `<img src="${logo}" alt="">` : ""}
    <b>CASH ME</b><span class="ver">جولة تعريفية</span>
    <button class="close" data-go="skip" title="تخطي">✕</button>
  </header>
  <main>
    <div class="shot">${image ? `<img src="${fileUrl(image)}" alt="">` : ""}<span class="badge">${escapeHtml(step.badge)}</span></div>
    <div class="copy">
      <h1>${escapeHtml(step.title)}</h1>
      <p>${escapeHtml(step.text)}</p>
      <ul>${points}</ul>
    </div>
  </main>
  <footer>
    <div class="dots">${dots}</div>
    <span class="sign">تنفيذ م/ وائل الجمال | 01222355769</span>
    <div class="buttons">
      <button class="skip" data-go="skip">تخطي الكل</button>
      <button class="next" data-go="${nextTarget}">${nextLabel}</button>
    </div>
  </footer>
</div>
<script>
  document.querySelectorAll("[data-go]").forEach(function (button) {
    button.addEventListener("click", function () {
      location.href = "https://tour.cashme/" + button.dataset.go;
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") location.href = "https://tour.cashme/skip";
    if (event.key === "Enter" || event.key === "ArrowLeft") {
      location.href = "https://tour.cashme/${nextTarget}";
    }
  });
</script>
</body></html>`;
}

/** Second splash: art + real progress bar, shown right before the app window. */
function splashHtml(options = {}) {
  const art = options.art ? fileUrl(options.art) : "";
  const logo = options.logo ? fileUrl(options.logo) : "";
  const version = options.version || "";
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>
  :root{color-scheme:dark}
  *{margin:0;box-sizing:border-box}
  body{height:100vh;overflow:hidden;font-family:"Segoe UI",Tahoma,Arial,sans-serif;color:#e8eef6;
    background:radial-gradient(120% 120% at 20% 0%,#1e293b,#0b1220 62%,#05090f);display:grid;place-items:center;
    -webkit-app-region:drag;user-select:none}
  ${art ? `body::before{content:"";position:fixed;inset:0;background:url("${art}") center/cover no-repeat;opacity:.28;filter:blur(2px)}` : ""}
  .card{position:relative;display:flex;flex-direction:column;align-items:center;gap:18px;padding:30px 40px;
    border-radius:22px;background:rgba(9,15,26,.72);border:1px solid rgba(148,163,184,.16);
    box-shadow:0 30px 70px rgba(0,0,0,.6);backdrop-filter:blur(10px);min-width:400px}
  .logo{width:96px;height:96px;object-fit:contain;background:#fff;border-radius:24px;padding:8px;
    box-shadow:0 16px 34px rgba(0,0,0,.5)}
  h1{font-size:23px;letter-spacing:1px}
  h1 span{color:#fb923c;font-size:13px;letter-spacing:0;margin-inline-start:6px}
  p{font-size:12px;color:#9db0c8;min-height:17px}
  .bar{width:320px;height:6px;border-radius:99px;background:rgba(148,163,184,.2);overflow:hidden}
  .bar i{display:block;height:100%;width:0;border-radius:99px;
    background:linear-gradient(90deg,#fb923c,#ea580c);transition:width .35s ease}
  .pct{font-size:11px;color:#fb923c;font-weight:700}
  .foot{font-size:10px;color:#64748b;letter-spacing:.4px}
</style></head>
<body><div class="card">
  ${logo ? `<img class="logo" src="${logo}" alt="">` : ""}
  <h1>CASH ME<span>${version}</span></h1>
  <div class="bar"><i id="bar"></i></div>
  <p id="msg">جاري تحضير مساحة العمل…</p>
  <span class="pct" id="pct">0%</span>
  <span class="foot">تنفيذ م/ وائل الجمال | 01222355769</span>
</div>
<script>
  var steps = [[8,"تجهيز الملفات…"],[26,"فتح قاعدة البيانات…"],[48,"تحميل الأصناف والإعدادات…"],[70,"تشغيل خادم التطبيق…"],[88,"تجهيز شاشة البيع…"],[100,"جاهز!"]];
  var index = 0, bar = document.getElementById("bar"), msg = document.getElementById("msg"), pct = document.getElementById("pct");
  function tick() {
    if (index >= steps.length) return;
    bar.style.width = steps[index][0] + "%";
    msg.textContent = steps[index][1];
    pct.textContent = steps[index][0] + "%";
    index += 1;
    setTimeout(tick, 520 + Math.random() * 380);
  }
  tick();
</script>
</body></html>`;
}

module.exports = { tourHtml, splashHtml, TOUR_STEPS };
