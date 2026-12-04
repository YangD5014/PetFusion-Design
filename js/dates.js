/* 首页日期：按当前系统时间生成日期条，并高亮今天 */
(function () {
  const WEEK = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // 顶部问候里的日期
  const todayLine = document.getElementById("today-line");
  if (todayLine) {
    todayLine.textContent =
      `${now.getMonth() + 1} 月 ${now.getDate()} 日 · Luna 的今日`;
  }

  // 日期条：今天前 3 天 + 今天 + 后 2 天
  const strip = document.getElementById("week-strip");
  if (!strip) return;

  const frag = document.createDocumentFragment();
  for (let offset = -3; offset <= 2; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);

    const col = document.createElement("div");
    col.className = "day-col" + (offset === 0 ? " is-active" : "");

    const label = document.createElement("span");
    if (offset === 0) {
      label.style.fontSize = "10px";
    } else {
      label.className = "t-caption";
      label.style.fontSize = "10px";
    }
    label.textContent = WEEK[d.getDay()];

    const num = document.createElement("b");
    num.textContent = String(d.getDate());

    col.append(label, num);
    frag.appendChild(col);
  }
  strip.replaceChildren(frag);
})();
