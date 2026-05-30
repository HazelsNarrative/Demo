# 配表说明

游戏文本与关卡数据通过 **CSV 配表** 维护，导入后生成程序可读的 JSON。

```
tables/*.csv  ──→  npm run import-tables  ──→  src/data/generated/*.json  ──→  游戏运行时读取
```

> 建议用 Excel / WPS / Numbers 编辑 `tables/` 下的 CSV（UTF-8）。  
> 修改配表后执行 `npm run import-tables`，或直接 `npm run dev`（会自动导入）。

---

## 一、关卡配表

### 1. `Level.csv` — 关卡主表

| 字段 | 说明 | 示例 |
|------|------|------|
| level_id | 关卡唯一 ID | level1 |
| level_name | 关卡名称（顶栏显示） | 林夏的客厅 |
| game_title | 开场标题 | 断舍离 |
| subtitle | 开场副标题 | 叙事整理游戏 · Web Demo |
| intro_text | 开场说明正文 | 林夏刚分手…… |
| intro_tips | 操作提示，`\|` 分隔多条 | 点击垃圾→…\|点击可整理物→… |
| start_button | 开始按钮文字 | 开始整理 |
| task_panel_title | 左上角任务栏标题 | 今日整理目标 |
| room_width | 房间宽（像素） | 900 |
| room_height | 房间高 | 620 |
| bg_color | 地板背景色 | #c8b8a8 |
| npc_name | NPC 名称 | 林夏 |
| npc_mood | NPC 初始心情 | 低落 |
| trash_target | 垃圾目标数量 | 20 |
| boyfriend_target | 前男友物品目标数量 | 8 |

---

### 2. `LevelTasks.csv` — 左上角任务目标

| 字段 | 说明 | 示例 |
|------|------|------|
| level_id | 所属关卡 | level1 |
| task_key | 任务唯一 key | trash |
| task_type | trash / zone / boyfriend | zone |
| icon | 显示 emoji | 🛋 |
| display_label | 任务名称 | 沙发区域 |
| sort_order | 排序（小在前） | 1 |
| zone_id | 区域任务填 zone_id | sofa_zone |

程序会自动拼接进度：
- `trash` → `垃圾（12/20）`
- `zone` → `沙发区域（完成）`
- `boyfriend` → `前男友物品（4/8）`

---

### 3. `LevelZones.csv` — 清洁区域

| 字段 | 说明 | 示例 |
|------|------|------|
| level_id | 所属关卡 | level1 |
| zone_id | 区域 ID（与 LevelTasks.zone_id 对应） | sofa_zone |
| zone_label | 区域名称 | 沙发区域 |
| clean_condition | 清洁条件 | noItems |
| points | 多边形顶点，`x,y\|x,y` | 70,120\|370,120\|370,260\|70,260 |

---

### 4. `LevelItems.csv` — 关卡物品

| 字段 | 说明 | 示例 |
|------|------|------|
| level_id | 所属关卡 | level1 |
| item_id | 物品 ID | s01 |
| item_name | 物品名称（hover 显示） | 演唱会门票 |
| item_type | trash / placeable / boyfriend / story，多个用 `\|` | boyfriend\|story |
| x, y | 坐标 | 320, 360 |
| z_index | 图层 | 10 |
| story_topic_id | 剧情物品绑定话题 | concert |
| rotation | 旋转角度（可选） | 15 |
| width, height | 尺寸（可选） | 44, 36 |

---

## 二、对话配表

### 5. `Dialogue.csv` — 对话总表（一张表搞定）

用 `record_type` 区分行类型，其余列按类型填对应字段，不用的留空。

| record_type | 用途 |
|-------------|------|
| topic | 话题入口 |
| node | NPC 对话节点 |
| choice | 玩家分支选项 |
| trigger | 物品点击触发话题 |
| ending | 结局 |

**公共列说明：**

| 列名 | topic | node | choice | trigger | ending |
|------|-------|------|--------|---------|--------|
| topic_id | ✓ 话题 ID | 可选 | | ✓ | |
| title | ✓ 侧栏标题 | | | | ✓ 结局标题 |
| start_node_id | ✓ 起始节点 | | | | |
| node_id | | ✓ 节点 ID | ✓ 所属节点 | | |
| speaker | | ✓ 说话人 | | | |
| text | | ✓ 对话正文 | ✓ 选项文字 | | ✓ 结局正文 |
| choice_id | | | ✓ 选项 ID | | |
| next_node_id | | | ✓ 跳转节点 | | |
| ending_flag | | | ✓ 结局标记 | | |
| item_id | | | | ✓ 物品 ID | |
| note | | | | ✓ 备注 | |
| ending_id | | | | | ✓ 结局 ID |
| condition_flag | | | | | ✓ 触发条件 |

**示例：**

```csv
record_type,topic_id,title,start_node_id,node_id,speaker,text,choice_id,next_node_id,ending_flag,item_id,note,ending_id,condition_flag
topic,concert,演唱会门票,concert_1,,,,,,,,,,
node,concert,,,concert_1,林夏,其实那天挺开心的……,,,,,,,
choice,,,,concert_1,,为什么分手？,c1,concert_2,,
trigger,concert,,,,,,,,s01,演唱会门票,,
ending,,新的开始,房间终于干净了……,,,,,,,new_beginning,understanding
```

> 物品触发仍需与 `LevelItems.csv` 的 `story_topic_id` 保持一致。

---

## 三、工作流程

```bash
# 1. 编辑 tables/*.csv

# 2. 导入生成 JSON
npm run import-tables

# 3. 启动游戏（dev 会自动导入）
npm run dev
```

生成文件：

| 输出 | 内容 |
|------|------|
| `src/data/generated/level1.json` | 关卡完整数据 |
| `src/data/generated/dialogue.json` | 对话完整数据 |
| `src/data/generated/manifest.json` | 关卡列表索引 |

---

## 四、新增关卡

1. 在 `Level.csv` 增加一行 `level2`
2. 在 `LevelTasks.csv` / `LevelZones.csv` / `LevelItems.csv` 填 `level_id=level2`
3. 运行 `npm run import-tables` → 生成 `level2.json`
4. 在代码中切换 `manifest.defaultLevelId` 或后续做多关卡入口

---

## 五、配表文件一览

```
tables/
├── Level.csv          # 关卡主表（名称、开场、NPC、目标数量）
├── LevelTasks.csv     # 左上角任务列表
├── LevelZones.csv     # 沙发/地毯等区域
├── LevelItems.csv     # 所有物品
└── Dialogue.csv       # 对话总表（话题/节点/选项/触发/结局）
```

详细对话逻辑说明见 [DIALOGUE_CONFIG.md](./DIALOGUE_CONFIG.md)。
