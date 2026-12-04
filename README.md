# PetFusion Design

PETA 宠物智能穿戴 App 高保真交互原型，采用 **Color Bento（彩色便当盒）** 视觉风格：浅石磨灰画布、高饱和薰衣草紫 / 姜黄 / 酸绿 / 纯白模块、24px 大圆角零阴影，以及纯黑悬浮胶囊底栏。

## 页面

| 页面 | 说明 |
| --- | --- |
| `index.html` | 原型总览画廊（5 个核心页面） |
| `首页.html` | 今日：实时状态、今日活动、AI 健康助手 |
| `健康.html` | 步数、心率、睡眠、体温、AI 建议 |
| `回看.html` | 活动回放、彩色时间轴、关键时刻 |
| `社交.html` | 附近地图卡片、每日故事、宠物动态 |
| `我的.html` | 智能马甲 3D 展示、设备序列号、保修卡、数字孪生体 |
| `地图.html` | 完整社交地图（由社交页地图卡片进入） |
| `启动页.html` | 品牌启动故事（非主导航页面） |

## 技术栈

- 纯静态 HTML / CSS / JavaScript，无需构建
- 设计令牌与组件：`css/bento.css`
- 图标：内联 SVG（`js/bento.js`）
- 3D：Three.js + GLTF / Draco（`js/petaScene.js`、`js/vest3d.js`、`js/luna3d.js`）

## 目录结构

```
PrototypeV2/
├── index.html
├── 首页.html / 健康.html / 回看.html / 社交.html / 我的.html
├── 地图.html / 启动页.html
├── css/
│   └── bento.css
├── js/
│   ├── bento.js
│   ├── petaScene.js
│   ├── vest3d.js
│   └── luna3d.js
└── assets/
    ├── images/            # 页面图片
    ├── draco/             # Draco 解码器
    └── *.glb              # 3D 模型
```

## 本地预览

```bash
cd PrototypeV2
python3 -m http.server 8080
```

打开 `http://localhost:8080/index.html`。

## 静态资源

所有图片与 3D 模型统一存放在 `assets/`，并通过 jsDelivr 加速访问：

```
https://cdn.jsdelivr.net/gh/YangD5014/PetFusion-Design@main/assets/
```

## 部署

线上预览：http://124.222.169.94:2000/UI/
