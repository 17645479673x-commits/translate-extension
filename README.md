# 划词翻译浏览器插件

划词弹出「译」按钮 → 调 brain `/task/exec` 同步执行翻译工作流 → 原文/译文各一个按钮调 `/audio/tts` 朗读。
原文是单个英文单词时，面板顶部额外显示该单词的美式 IPA 音标，并把音标逐音素拆成中文提示，方便照着念。
单词本：翻译工作流内部用 KV 工具把单词存入 `wordbook_` 前缀，skin 站点「素质提升器 → 单词本」页面展示，插件无感知。
MV3 原生 JS，无构建无依赖。

## 工作流契约（`5RFHzuBS` 划词翻译-翻译）

输入：纯文本（划词内容，不是 JSON）。方向自动判断：含中文 → 美式英文，否则 → 简体中文。

输出 JSON 字符串：

```json
{"ok":true,"src":"apple","word":"apple","phonetic":"/ˈæp.əl/","sounds":"æ — 张大嘴，像 cat 里的 a\np — 送气，轻爆破","dir":"en2zh","dst":"苹果"}
```

- `word` / `phonetic` / `sounds` 只在原文是单个英文单词时非空（句子里的词不给音标）；
  `sounds` 是逐音素的中文念法提示，换行分隔；
- `dir` 为 `en2zh` / `zh2en`；
- 失败：`{"ok":false,"error":"原因"}`。
- 拓扑：`START → AGENT(JSON 模式) → CODE(校验/兜底) → END`；
  CODE 节点会把音标里非标准的组合变音符（如 t+U+032C）清洗成标准 IPA（闪音 → `ɾ`），避免前端显示方块。

## 加载

1. Chrome/Edge 打开 `chrome://extensions` → 开发者模式 → 「加载已解压的扩展程序」选本目录
2. 点插件图标 → 填 brain 服务器地址（默认 `http://192.168.31.73:10100`）、token 和翻译工作流 ID（默认 `5RFHzuBS` 划词翻译-翻译）→ 保存
3. 任意网页划词 → 点「译」

token 获取：已登录 brain/skin 站点的浏览器 F12 → Application → Cookies → 复制 `token` 的值。
（服务端动态 token 每 3 天轮换，过期后重新复制一次即可。）
工作流 ID 获取：skin 站点 `/workflow` 页面；翻译方向自动判断（含中文译英，否则译中）在工作流 prompt 里。

## 文件

| 文件 | 作用 |
|---|---|
| `background.js` | 统一调 brain API（service worker 不受页面 CORS 限制），token 用 `?token=` 参数鉴权；翻译走 `/task/exec` 同步执行工作流 |
| `content.js` / `content.css` | 划词按钮 + 译文面板（含音标行）+ 朗读 |
| `popup.html` / `popup.js` | 服务器地址、token、工作流 ID 配置 |
