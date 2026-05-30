# 对话配置说明

配置文件：`tables/Dialogue.csv` → 导入后 `src/data/generated/dialogue.json`

关卡物品绑定：`tables/LevelItems.csv` 的 `story_topic_id` 与 `Dialogue.csv` 中 `record_type=trigger` 的行

---

## 整体流程

```
玩家点击 story 物品
    ↓
读取 itemTriggers[物品ID] 或 level 中的 storyTopicId
    ↓
解锁 topics[topicId]（NPC 头像显示「新话题」）
    ↓
玩家点击 NPC 头像打开聊天
    ↓
从 topics[topicId].startNodeId 进入 nodes 对话树
    ↓
玩家选择 choices → 跳转 nextNodeId → 分支剧情
    ↓
choices.endingFlag 影响最终 endings
```

---

## 配置表结构

### 1. itemTriggers — 物品触发映射

| 字段 | 说明 |
|------|------|
| key | 物品 ID（与 level1.json 中 `items[].id` 一致） |
| topicId | 解锁的话题 ID |
| note | 备注（可选，仅用于编辑） |

示例：

```json
"s01": { "topicId": "concert", "note": "演唱会门票" }
```

对应 level1.json：

```json
{ "id": "s01", "name": "演唱会门票", "type": ["story"], "storyTopicId": "concert" }
```

> 运行时以物品上的 `storyTopicId` 为准；`itemTriggers` 作为总览配置表，方便策划查阅和对照。

---

### 2. topics — 话题入口

| 字段 | 说明 |
|------|------|
| title | 话题标题（显示在聊天侧栏 Tab） |
| startNodeId | 进入对话时的第一个节点 ID |

```json
"concert": { "title": "演唱会门票", "startNodeId": "concert_1" }
```

---

### 3. nodes — 对话节点（分支剧情）

| 字段 | 说明 |
|------|------|
| id | 节点唯一 ID |
| speaker | 说话人（如「林夏」） |
| text | 对话正文 |
| topicId | 所属话题（可选） |
| choices | 玩家选项数组（可选，无则对话结束） |

**choices 选项：**

| 字段 | 说明 |
|------|------|
| id | 选项 ID |
| text | 选项显示文字 |
| nextNodeId | 选择后跳转的节点 ID |
| endingFlag | 结局标记（影响最终 ending，可选） |

示例分支：

```json
"concert_1": {
  "speaker": "林夏",
  "text": "其实那天挺开心的……",
  "choices": [
    { "id": "c1", "text": "为什么分手？", "nextNodeId": "concert_2" },
    { "id": "c2", "text": "你还喜欢他？", "nextNodeId": "concert_3" },
    { "id": "c3", "text": "先不聊这个", "nextNodeId": "concert_end" }
  ]
}
```

---

### 4. endings — 结局

| 字段 | 说明 |
|------|------|
| title | 结局标题 |
| text | 结局正文 |
| condition | 触发条件（可选） |

```json
"new_beginning": {
  "title": "新的开始",
  "text": "……",
  "condition": { "flag": "understanding" }
}
```

优先级：玩家在对话中积累的 `endingFlag` → 匹配 endings.condition → 否则使用 `default`。

---

## 如何新增一条剧情线

1. 在 **level1.json** 添加 story 物品，设置 `storyTopicId`
2. 在 **dialogue.json** 的 `itemTriggers` 添加映射
3. 在 `topics` 添加话题入口
4. 在 `nodes` 编写对话节点和 choices 分支
5. （可选）在 `endings` 添加新结局条件

### 最小示例：添加「旧信件」剧情

**level1.json** — 新增物品：

```json
{
  "id": "s04",
  "name": "旧信件",
  "type": ["story"],
  "x": 500,
  "y": 350,
  "zIndex": 8,
  "storyTopicId": "letter"
}
```

**dialogue.json**：

```json
"itemTriggers": {
  "s04": { "topicId": "letter", "note": "旧信件" }
},
"topics": {
  "letter": { "title": "旧信件", "startNodeId": "letter_1" }
},
"nodes": {
  "letter_1": {
    "id": "letter_1",
    "speaker": "林夏",
    "text": "这是去年生日他写给我的……",
    "topicId": "letter",
    "choices": [
      { "id": "l1", "text": "你还留着？", "nextNodeId": "letter_2" },
      { "id": "l2", "text": "烧掉吧", "nextNodeId": "letter_end", "endingFlag": "decisive" }
    ]
  },
  "letter_2": {
    "id": "letter_2",
    "speaker": "林夏",
    "text": "嗯，一直舍不得。",
    "choices": [
      { "id": "l3", "text": "文字会骗人，但你的感受不会", "nextNodeId": "letter_end", "endingFlag": "understanding" }
    ]
  },
  "letter_end": {
    "id": "letter_end",
    "speaker": "林夏",
    "text": "……我知道了。",
    "topicId": "letter"
  }
}
```

---

## 当前第一关话题一览

| 物品 | 物品 ID | 话题 ID | 话题标题 |
|------|---------|---------|----------|
| 演唱会门票 | s01 | concert | 演唱会门票 |
| 拍立得照片 | s02 | polaroid | 拍立得照片 |
| 情侣马克杯 | s03 | mug | 情侣马克杯 |
| 篮球 | b08 | basketball | 篮球 |

---

## 相关代码

| 文件 | 职责 |
|------|------|
| `tables/Dialogue.csv` | 对话总表（策划编辑） |
| `src/data/generated/dialogue.json` | 导入后的对话配置 |
| `src/data/generated/level1.json` | 导入后的关卡配置 |
| `src/hooks/useGameState.ts` | 解锁话题、对话状态、结局判定 |
| `src/components/ChatSidebar.tsx` | 对话 UI |
| `src/game/GameEngine.ts` | 点击 story 物品 → onStoryDiscovered |
