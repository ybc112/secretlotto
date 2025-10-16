# 部署指南

本文档说明如何将秘密抽奖游戏部署到 GitHub 和 Vercel。

## 项目结构

```
秘密抽奖游戏/
├── frontend/           # 前端文件（将部署到 Vercel）
│   ├── index.html     # 主页面
│   ├── app.js         # 应用逻辑
│   ├── styles.css     # 样式文件
│   └── contract-config.js # 合约配置
├── contracts/         # 智能合约
├── vercel.json        # Vercel 配置文件
└── .gitignore         # Git 忽略文件
```

## 部署步骤

### 1. 准备 GitHub 仓库

1. 在 GitHub 上创建新仓库
2. 将本地代码推送到 GitHub

### 2. 部署到 Vercel

1. 访问 [Vercel](https://vercel.com)
2. 使用 GitHub 账号登录
3. 导入 GitHub 仓库
4. Vercel 会自动检测到 `vercel.json` 配置

## 配置说明

### vercel.json 配置

- `outputDirectory`: 指定前端文件目录
- `rewrites`: 配置 SPA 路由重写
- `headers`: 设置安全头部

### 环境变量

如果需要配置环境变量，在 Vercel 项目设置中添加：

- `VITE_CONTRACT_ADDRESS`: 合约地址
- `VITE_NETWORK_ID`: 网络 ID

## 注意事项

1. 确保合约已部署到 Sepolia 测试网
2. 更新 `contract-config.js` 中的合约地址
3. 前端是纯静态文件，无需服务器端渲染
4. Vercel 会自动提供 HTTPS 和 CDN

## 故障排除

- 如果部署失败，检查 `vercel.json` 配置
- 确保所有文件路径正确
- 检查浏览器控制台是否有 JavaScript 错误