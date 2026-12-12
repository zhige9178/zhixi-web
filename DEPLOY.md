# 三步部署到 GitHub Pages

## ① 建仓库

手机浏览器：github.com → 右上 **+** → New repository

- 名字：`zhixi-web`
- 选 **Public**（Pages 免费版必须公开）
- 不要勾任何初始化选项

## ② 推代码

```bash
cd ~/workspace/zhixi/web
git init
git add .
git commit -m "知隙网页版"
git branch -M main
git remote add origin https://github.com/你的用户名/zhixi-web.git
git push -u origin main
```

推送时用户名填 GitHub 名，密码位置**粘贴 token**。

## ③ 开 Pages

仓库页 → **Settings** → 左边 **Pages**
→ Source 选 **Deploy from a branch**
→ Branch 选 **main**，目录选 **/ (root)**
→ **Save**

等 1-2 分钟，顶部会出现：

```
Your site is live at https://你的用户名.github.io/zhixi-web/
```

## ④ iPhone 上装

1. Safari 打开那个地址（**必须 Safari**，微信里不行）
2. 点底部「共享」按钮
3. 往下找「添加到主屏幕」
4. 点「添加」

桌面上就有「知隙」了。

---

## 如果页面空白

1. 检查 `index.html` 是不是在仓库**根目录**（不是 `web/` 子目录）
2. F12 / Safari 检查器看 Console 报错
3. 确认 `data.js` 等文件都推上去了

## 更新

```bash
cd ~/workspace/zhixi/web
git add .
git commit -m "更新"
git push
```

浏览器刷新就生效。Service Worker 会缓存旧版，**强制刷新**（长按刷新按钮）可清缓存。
