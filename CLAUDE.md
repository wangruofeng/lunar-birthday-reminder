# CLAUDE.md

农历生日提醒应用：录入农历生日，自动换算公历、日历展示、未来 7 天提醒，数据存 localStorage，无后端。

## 运行

仓库为多子项目结构，每套实现独立运行：

| 目录 | 技术栈 | 命令 | 默认端口 |
|------|--------|------|----------|
| coze/ | Next.js 16 + shadcn/ui（强制 pnpm） | `pnpm install && pnpm dev` | 3001（`PORT` 可覆盖） |
| cursor/ | Vite + React JSX + Framer Motion | `npm install && npm run dev` | 3000 |
| gemini/ | Vite + React TypeScript | `npm install && npm run dev` | 3002 |
| kimi/ | Vite + React TS + 多语言 | `npm install && npm run dev` | 5173 |

测试：coze 用 `pnpm test`（Jest），其余用 `npm test`（Vitest）。

## 目录约定

- 根 `index.html` 为线上导航页（GitHub Pages 子路径 `/lunar-birthday-reminder/`）
- 各子目录自成一体，依赖与配置互不共享；农历库：cursor 用 `solarlunar`，gemini/kimi 用 `lunar-javascript`
- 文档：`DEPLOYMENT.md`（部署结构与端口）、`CHANGELOG.md`（Keep a Changelog 格式，新功能记入 Unreleased）
- `debug.html` 为部署调试页，不属于线上站点

## 部署

push main 触发 `.github/workflows/deploy.yml`：构建四子项目 → 合并到 `deploy/` → 发布 Pages（不推 gh-pages 分支）。kimi 靠 CI 注入 `BASE_PATH`，coze 靠 `BASE_PATH`/`ASSET_PREFIX`，改构建配置时同步更新 DEPLOYMENT.md。

## 当前状态与下一步

- 线上：<https://blog.wangruofeng007.com/lunar-birthday-reminder/>
- 近期迭代集中在 cursor 版（InfoTooltip、日历点击弹框、表单校验）
- 下一步：稳定 cursor 版后考虑将其余版本标记为归档或精简
