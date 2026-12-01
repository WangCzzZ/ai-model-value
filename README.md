# AI 模型能效与性价比分析工具（AI Model Value）

基于 [Artificial Analysis (AA 榜)](https://artificialanalysis.ai/) 与 [ModelDial](https://modeldial.com/) 公开实测数据构建的交互式「AI 能效曲线」可视化分析站。

帮助你把同一模型从 Low 到 Xhigh / Max 的不同思考档位串成折线，一眼看清边际收益拐点，在**同一品牌 / 同一套会员额度池内**找准日常最省钱、最高效的「甜点思考强度」以及难题升级路径。

## 🔗 在线体验与视频简介

- **永久免费公开版（GitHub Pages，免 401）**：https://wangczzz.github.io/ai-model-value/
- **海外备用版（Vercel）**：https://ai-model-value.vercel.app
- **B 站完整用法简介视频**：https://www.bilibili.com/video/BV1Aq15z5EDP/

## ✨ 核心特色

1. **同模型思考档位连线**：把同一款模型的不同思考强度连成折线（类比硬件能效曲线），直观看出哪一档开始钱花几倍却几乎不涨分。
2. **均匀线性坐标 + 动态甜点绿区**：使用均匀线性单任务花费作横轴（避免对数坐标弱化数倍价格差），左上角弧形绿区会随当前筛选和隐藏点实时重算。
3. **右键隐藏极值点自动舒展**：遇到个别几十美元的天价 Max 点把整张图挤扁时，右键即可隐藏该点或右侧更贵的点，坐标轴与绿区自动放大重算。
4. **拖拽两点拉虚线实时对比**：按住任意圆点拖到另一点，右下角固定弹出对比卡片（沿用图表原色、思考强度五级分色、各模型最高档标 👑），切榜单自动保留连线。
5. **多模型全榜性价比横评**：双击圆点加入对比栏，横向拉通全部细分榜单对比得分、花费、耗时与输出速度。
6. **双数据源 + 去噪本地化**：内置 AA 榜与 ModelDial 编程实战榜，默认按厂商分栏、隐藏半年以上旧模型，各榜单均配简明中文场景说明。

## 🚀 本地运行

需要 Node.js 18+，零第三方运行依赖：

```bash
git clone https://github.com/WangCzzZ/ai-model-value.git
cd ai-model-value
node server.js
```

启动后在浏览器访问 `http://127.0.0.1:3899` 即可使用（首次打开可点击右上角「更新数据」自动抓取最新榜单）。

## 🤝 社区友链与致谢

- 友链：[LINUX DO — 真诚、友善、团结、专业的中文技术社区](https://linux.do/)
- 数据来源：[Artificial Analysis](https://artificialanalysis.ai/)、[ModelDial](https://modeldial.com/)

## 📄 开源协议

本项目基于 [MIT License](./LICENSE) 完全免费开源，欢迎交流与二次开发。
