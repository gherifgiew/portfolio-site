# 作品集与接单主页

- 线上地址：<https://gherifgiew.github.io/portfolio-site/>
- 仓库：<https://github.com/gherifgiew/portfolio-site>

## 怎么改

- **改名字 / 微信号 / 闲鱼 / 小红书 / 邮箱 / 接单时间**：编辑 `profile.js` 里的 `window.PROFILE`，保存后推送即可。
- **改正文、价格、作品**：编辑 `index.html`。作品图放在 `assets/`，文件名与 `index.html` 里引用的一致。
- 页面里的 `data-profile="xxx"` 占位由 `profile.js` 自动填充；`profile.js` 没填的键会保留 `index.html` 里的默认文字。

## 怎么更新

```bash
cd deploy-github/portfolio-site
git add .
git commit -m "update profile"
git push
```

推送后 GitHub Pages 一般 30–90 秒内自动重新部署。

> 如果 `git push` 报 `non-fast-forward` 或 `Connection reset`：说明本机历史和远端没对齐（2026-12-28 的资料修改是走 GitHub API 提交的）。先执行 `git fetch origin main && git reset --hard origin/main`，本地文件会和线上保持一致，然后再改再推送。
