# EtherWM

[项目主页](https://etherwm.github.io/) · [arXiv 2612.26939v2](https://arxiv.org/abs/2612.26939v2) · [公开版 PDF](assets/paper/paper.pdf) · [BibTeX](assets/paper/etherwm.bib)

打开 index.html 即可本地查看。页面脚本、图表与媒体使用相对路径，无远程运行时依赖。首页的 arXiv 链接打开最新论文记录。页面配图、表格和仓库内的 24 页 PDF 对应 2026 年 12 月 17 日的 v2。

## 论文与网页

| 章节 | 论文与演示 |
|---|---|
| Overview | 173 秒、1080p、25 fps 的有声视频与图 1 可切换。片头使用 Kimiko Ishizaka 演奏的巴赫 BWV 846，录音以 CC0 发布。 |
| Method | 图 2 中 H1 保留近期参考，H2 从更早的历史中读取信息。每个视频块预测一次增量，每个去噪步使用该预测。 |
| Long Horizon | 图 3、4、6 和表 4。单条 110 秒示例与 200 条轨迹的分窗统计分开展示。 |
| More Results | 图 7 的 DROID 五路关键帧与表 12 的时序一致性评估。另有四组日常场景视频，数据集归属未经确认。 |
| Generalization | 叠衣示例见图 5、9，桌面迁移见图 10。表 3 比较匹配与迁移准确率，表 6 给出逐帧评分。 |
| Ablations | 图 12、13 和表 8–11，含组件、校正机制及配对置信区间。 |
| Evaluation | 图 8 的 WorldOracle 双榜、图 11 和 14 的真机实验、表 7 和 13 的成功率，以及表 5 的 WorldArena 七项指标。 |
| Citation | 20 位作者与题名、年份、编号均取自 [arXiv BibTeX](https://arxiv.org/bibtex/2612.26939)。仅重新换行并用花括号保护 EtherWM 的大小写。 |

## 视频来源

[视频](assets/videos/etherwm-teaser.mp4) 与 [封面](assets/videos/etherwm-teaser.webp) 独立于下方的 22 个实验视频。实验片段来自 13 个文件，保留原始帧率和帧数，分路裁剪记录见 [manifest.json](assets/videos/manifest.json)。

| 原文件 | 网页输出 / 用途 |
| --- | --- |
| 3.mp4 | `sink-gt`、`sink-etherwm`、`sink-oscar`：左 / 中 / 右三路；首页复用 EtherWM |
| 4.mp4、5.mp4 | `fold-scene2-gt`、`fold-scene1-gt`：左侧原始 GT，分别作为动作来源和场景来源 |
| 6.mp4 | `kitchen-gt`、`kitchen-etherwm`：日常场景第一例；GT 另作为擦拭迁移的动作来源 Scene 2 |
| 0.mp4、1.mp4、7.mp4 | `window-*`、`cloth-*`、`cup-*`：左 GT、右 EtherWM |
| 2.mp4 | `wipe-etherwm`、`wipe-ctrl`、`wipe-mini`：按 Figure 10 对照，左 / 中 / 右 |
| Generalization2_wipe.mp4 | `wipe-oscar`：第二栏，补齐 Figure 10 四模型比较 |
| ablation_ours.mp4 | `ablation-gt`、`ablation-etherwm`：左 GT、右 EtherWM |
| ablation_no_motion_tower.mp4 | `ablation-no-motion`：右侧 |
| ablation_no_motion_tower_and_memory.mp4 | `ablation-no-motion-or-memory`：右侧 |
| ablation_no_memory.mp4 | `ablation-no-memory`：左侧 Original inference，经用户向素材方核实后用于 Without memory |

## 时间轴与曲线

- 主时间轴按论文秒数标记，各视频卡片显示实际导出时间。水槽 109 秒、叠衣 45.8 / 31.4 秒、桌面 65.8 秒、消融 29 / 26.6 秒。不同长度的片段按相对进度联动，不假设逐帧对应。
- DROID 五路、叠衣迁移预测、桌面迁移的接收场景使用论文关键帧，角标标出帧的时间。迁移的动作来源是另一场景的真实轨迹。
- PSNR 与 SSIM 使用论文第 13 页图 6 和图 7 的原图。assets/curve-data.js 只记录横轴左右边界，供进度指针定位。页面没有从图片反推测量值。
- Without memory 使用经确认的 Original inference 画面。保留三种消融切换、整组拖动、播放倍速及离屏暂停。

## 维护

- 修改样式表或脚本后，运行 `node scripts/validate.mjs --update-assets`，把更新后的 `index.html` 一起提交。版本号由文件内容生成，避免浏览器沿用旧缓存。
- content.js 配置视频、表格和资源链接。尚未公开的代码、检查点与数据集保留占位提示。
- scripts/prepare_videos.py 可增量导出实验视频。scripts/package.py 打包离线目录。
- 更新引用时同步检查 index.html 中的 citation 元数据、可复制的 BibTeX 与 assets/paper/etherwm.bib。同步更新 PDF 及配图后运行 node scripts/validate.mjs。
