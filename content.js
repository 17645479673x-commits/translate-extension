// 划词 → 浮动「译」按钮 → 译文面板（原文/译文各一个朗读按钮）。全部走 background 调 brain。

const btn = Object.assign(document.createElement("div"), { id: "__tr_btn", textContent: "译", hidden: true });

const panel = document.createElement("div");
panel.id = "__tr_panel";
panel.hidden = true;
panel.innerHTML = `
  <div class="tr-head"><span class="tr-src"></span><span class="tr-close">×</span></div>
  <div class="tr-body">点击「译」开始翻译</div>
  <div class="tr-foot">
    <button class="tr-do">译</button>
    <button class="tr-say-src">🔊 原文</button>
    <button class="tr-say-tr" disabled>🔊 译文</button>
  </div>`;
document.documentElement.append(btn, panel);

const $ = (sel) => panel.querySelector(sel);
let selectedText = "";
let translation = "";
let audio = null;

function speak(mp3) {
  audio?.pause();
  audio = new Audio("data:audio/mpeg;base64," + mp3);
  audio.play();
}

async function translate() {
  translation = "";
  $(".tr-say-tr").disabled = true;
  $(".tr-body").textContent = "翻译中…";
  const r = await chrome.runtime.sendMessage({ type: "translate", text: selectedText });
  if (r.error) return void ($(".tr-body").textContent = "⚠ " + r.error);
  translation = r.output;
  $(".tr-body").textContent = translation;
  $(".tr-say-tr").disabled = false;
}

btn.addEventListener("mousedown", (e) => {
  e.preventDefault(); // 别让页面抢掉选区
  e.stopPropagation();
  panel.querySelector(".tr-src").textContent = selectedText.length > 60 ? selectedText.slice(0, 60) + "…" : selectedText;
  $(".tr-body").textContent = "点击「译」开始翻译";
  btn.hidden = true;
  panel.hidden = false;
  translate();
});

$(".tr-close").addEventListener("click", hide);
panel.querySelector(".tr-do").addEventListener("click", translate);
panel.querySelector(".tr-say-src").addEventListener("click", async () => {
  const r = await chrome.runtime.sendMessage({ type: "tts", text: selectedText });
  if (r.mp3) speak(r.mp3);
});
panel.querySelector(".tr-say-tr").addEventListener("click", async () => {
  const r = await chrome.runtime.sendMessage({ type: "tts", text: translation });
  if (r.mp3) speak(r.mp3);
});

function hide() {
  panel.hidden = true;
  btn.hidden = true;
  audio?.pause();
}

// 捕获阶段监听：有些页面（编辑器等）在冒泡阶段 stopPropagation，冒泡监听会收不到 mouseup
document.addEventListener("mouseup", (e) => {
  if (btn.contains(e.target) || panel.contains(e.target)) return;
  const text = window.getSelection()?.toString().trim() || "";
  if (!text || text.length > 5000) return void hide(); // ponytail: 5000 字上限防误选整页喂给模型
  selectedText = text;
  const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
  btn.style.left = Math.min(rect.left, innerWidth - 40) + "px";
  btn.style.top = rect.bottom + 4 + "px";
  btn.hidden = false;
}, true);
document.addEventListener("mousedown", (e) => {
  if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) hide();
}, true);
document.addEventListener("keydown", (e) => e.key === "Escape" && hide());
