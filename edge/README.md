# 线上 Worker

`worker.mjs` 是免登录试玩页用的服务端入口。它复用根目录同一份网页与 RSS 解析引擎。

- 构建：在仓库根目录运行 `node edge/build.mjs`。产物为 `dist/server/index.js` 与同目录模块。
- 自测：运行 `node edge/test.mjs`。测试使用虚构 RSS，不查询任何真实用户。
- 托管：使用兼容 Fetch API 的 Worker 宿主，将 `dist/server/index.js` 配为入口。访问权限由托管平台控制；**公开试玩需要允许匿名访问**。GitHub Pages 不能直接运行这个后端。
- Worker 不写数据库或输出请求日志，使用无缓存响应。限流是 Worker 实例内的短期保护，不是跨实例的全局配额；如果使用反向代理，只有可信宿主应当提供 IP 头。
- 不含站点发布凭据或个人档案。不要把申请单、账号 ID、短评或运行日志写进仓库。
