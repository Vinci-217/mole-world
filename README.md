# 神秘花海 · 望川

这是一座独立创作的 Three.js 花谷，不是原仓库场景换色。沿坡石门开出约 127 米的游径，走过溪桥，终点是望川亭。地貌、结构、植被、角色和渲染从头编写，原曲继续使用仓库已有的旧页游存档。

[进入公开花谷](https://vinci-217.github.io/mole-world/) · [石门](https://vinci-217.github.io/mole-world/previews/mole-meadow-atelier/#gate) · [溪桥](https://vinci-217.github.io/mole-world/previews/mole-meadow-atelier/#bridge) · [望川亭](https://vinci-217.github.io/mole-world/previews/mole-meadow-atelier/#end)

## 操作

- **WASD** 行走，拖动画面环顾，**Shift** 快走，**G** 沿小径漫步或停下。手机用左侧摇杆，拖动右侧画面转身。
- **E** 在花匠旁邀请小芽同行，或送它回去；**T** 换时辰；**R** 回入口；**P** 存图；**V** 隐藏界面。
- 页面开始前不会自动出声。点击页面后播放 `BGM_131`，**M** 或音符按钮暂停。在线版读取同源的原存档，离线直接打开仓库里的网页时仍可以漫游，但不会下载音频。
- 可用 `?time=morning|day|gold|night` 选择时辰，`#gate`、`#slope`、`#friend`、`#bridge`、`#stream`、`#grove`、`#ridge`、`#end` 查看不同位置。例如在 `?time=gold#gate` 看石门斜阳。

## 制作

主路的石门、木石溪桥、望川亭使用新几何和程序材质。天空与远山分层，河水含镜像反射、折光和浅滩纹理，雾、落叶、花粉与飞瀑随时间和视角变化。桌面和触屏均可使用，实体设备性能取决于浏览器与显卡。

在 `src` 运行 `npm ci` 后执行 `npm run build`，重新生成根目录 `index.html`。成品可用支持 WebGL 2 的浏览器直接打开，不需 Node 环境。源码、原声出处与版本边界见 [REFERENCES.md](REFERENCES.md)。
