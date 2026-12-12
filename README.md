# 知隙 网页版

## 本地预览

```bash
cd web
python3 -m http.server 8899
# 打开 http://127.0.0.1:8899
```

## 部署到 GitHub Pages（免费）

1. 新建仓库 `zhixi-web`（Public）
2. 把 `web/` 里所有文件推到仓库根
3. Settings → Pages → Source 选 `main` 分支 `/root` → Save
4. 等 1 分钟，访问 `https://你的用户名.github.io/zhixi-web/`

## iPhone 上装成 App

1. Safari 打开上面的地址
2. 点底部「共享」→ 「添加到主屏幕」
3. 桌面上就有「知隙」了，打开是全屏的（没有地址栏）

## 网页版和安卓版的差别

| 功能 | 安卓 | 网页 |
|---|---|---|
| 做题/抽奖/阅读/统计 | ✅ | ✅ |
| 六步讲解 | ✅ | ✅ |
| AI 出题（DeepSeek） | ✅ | ✅ 直连 |
| 中文朗读（MiniMax） | ✅ | ✅ 直连 |
| 英文朗读（ElevenLabs） | ✅ | ❌ 退 Web Speech |
| 系统朗读 | Android TTS | ✅ Web Speech API |
| 录音跟读 | ✅ | ✅ MediaRecorder |
| 备份导出 | 写下载目录 | ✅ 浏览器下载 |
| 视频 | 本地文件 | ❌ 不支持 |
| 插件 | 读目录 | ⚠️ 存 localStorage |

## 数据安全（重要）

iOS Safari 对网页 App 的本地数据有清理机制：**7 天不访问可能被清空**。

所以网页版做了两件事：

1. 每次打开检查上次备份时间，超过 5 天提醒导出
2. 备份走浏览器下载，存到「文件」App

**养成每周导出一次的习惯。**

## 文件说明

```
index.html      主程序（含全部页面）
web-bridge.js   把原生桥在浏览器里实现一遍
manifest.json   PWA 配置（图标、全屏、名字）
sw.js           Service Worker（离线缓存）
icon-180.png    主屏幕图标
icon-512.png    启动画面图标（安卓）
data.js         题库（904 题）
words.js        单词（3289 个）
lessons.js      六步讲解（156 节）
scenes.js       情境（352 道）
steps.js        提示树（301 道）
wen.js          课文（23 篇）
guides.js       导语
figs.js         几何图
syn.js          雅思同义替换
read.js         雅思阅读
```

## 首次打开要联网

因为 AI 朗读和出题都要联网。首次加载完，之后断网也能用（Service Worker 已缓存）。
