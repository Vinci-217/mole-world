# 神秘花海 · 白石庄园

《望川》的欧洲庄园重制版。沿蔷薇拱门往坡下走，穿过石拱桥，再绕到庄园和玻璃花房。一条约 127 米的小径串起十个机位，另有一条砾石岔路通向庄园正门前。也可以离开小径自由走。

[进入公开场景](https://vinci-217.github.io/mole-world/?v=white-manor#gate) · [庄园正面](https://vinci-217.github.io/mole-world/?v=white-manor&time=day#manor) · [上一版《望川》](https://vinci-217.github.io/mole-world/previews/mole-meadow-atelier/)

## 操作

- **WASD** 行走，拖动画面环顾，**Shift** 快走，**G** 沿小径漫步或停下。手机用左侧摇杆，拖动右侧画面转身。
- **E** 在花匠旁邀请小伙伴同行，或送它回去；**T** 换时辰；**R** 回入口；**P** 存图；**V** 隐藏界面。右下角山峰图标可跳到任一机位。
- 页面开始前不会自动出声。点击页面后播放 `BGM_131`，**M** 或音符按钮暂停。在线版读取同源的原存档，离线直接打开仍可漫游，但不播放音频。
- 可用 `?time=morning|day|gold|night` 选择时辰；`?clean=1` 隐藏界面。机位是 `#gate`、`#slope`、`#vine`、`#friend`、`#bridge`、`#stream`、`#manor`、`#grove`、`#ridge`、`#end`。

## 制作

先做欧洲庄园概念图，再把屋顶、拱券、花房、植被、石材、色光与颗粒分开落实到 3D。参考页游的巨型藤蔓拱门也另建成三维地标。概念图只做构图和材质参考，不作为背景贴进游戏。角色是原创网格，以图像参考做造型，不包含官方模型。

在 `src` 运行 `npm ci` 后执行 `npm run build`，重新生成根目录 `index.html`。网页可用支持 WebGL 2 的浏览器直接打开，不需要 Node 环境。参见 [资料来源](REFERENCES.md)。

![白石庄园概念图，非实时截图](art/white-manor-concept.webp)
