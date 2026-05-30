# 断舍离叙事整理游戏 · Web Demo

基于 [DEVELOPMENT.md](../DEVELOPMENT.md) 开发的网页纵切片 Demo。

## 配表驱动

所有关卡文本、任务目标、对话内容在 CSV 配表中维护。详见 [TABLES.md](./TABLES.md)。

```
tables/               ← 配表（Excel 可编辑）
npm run import-tables ← 导入生成 JSON
src/data/generated/   ← 程序读取的配置
```

## 技术栈

- React + TypeScript
- PixiJS（2D 房间与物品交互）
- Tailwind CSS（UI 布局）

## 快速开始

```bash
cd game-app
npm install
npm run dev
```

浏览器打开终端显示的本地地址（默认 `http://localhost:5173`）。

## 游戏说明

- **垃圾**：点击后飞入左下角垃圾袋
- **可整理物**：点击拿起，再点击地面放置
- **前男友物品**：拖拽到纸箱
- **剧情物品**：点击后解锁 NPC 新话题，点击右上角头像聊天
- 完成全部目标后进入结局（根据对话选择有不同结尾）

## 关卡编辑器

访问 `/editor` 或点击游戏内「关卡编辑器」链接：

- 拖拽调整物品位置
- 编辑名称、类型、层级、旋转
- 绘制/编辑区域多边形
- 导入/导出关卡 JSON

## 项目结构

```
game-app/
├── tables/              # CSV 配表（策划编辑）
├── scripts/             # import-tables 导入脚本
├── src/data/generated/  # 导入生成的 JSON
├── src/components/
├── src/game/
└── ...
```
