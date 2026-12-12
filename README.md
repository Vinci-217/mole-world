# 神秘花海 · 石径与光

[打开独立预览](https://vinci-217.github.io/mole-world/previews/mole-stone-light/) · [返回《晴岚》](https://vinci-217.github.io/mole-world/previews/mole-bloom/)

从同一位置看两版：先比较拱门前的铺石与花影，再沿花径看庄园墙面和树荫，最后在溪边看桥洞与水面。拖动画面向下看，能近看石缝和草地的交界。

| 晴昼机位 | 石径与光 | 晴岚 |
| --- | --- | --- |
| 蔷薇拱门 | [新预览](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=day#gate) | [对照](https://vinci-217.github.io/mole-world/previews/mole-bloom/?time=day#gate) |
| 画中花径 | [新预览](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=day#postcard) | [对照](https://vinci-217.github.io/mole-world/previews/mole-bloom/?time=day#postcard) |
| 溪畔 | [新预览](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=day#stream) | [对照](https://vinci-217.github.io/mole-world/previews/mole-bloom/?time=day#stream) |

## 漫游路线

以[上午首版](https://vinci-217.github.io/mole-world/previews/mole-first/)的植被造型和地表画法为基础，在欧式花谷中重新布置。默认使用晴昼，可切换萤暮。沿蔷薇拱门往坡下走，穿过石拱桥，再绕到庄园和玻璃花房。一条约 127 米的小径串起十一个机位，另有一条砾石岔路通向庄园正门前。也可以离开小径自由走。默认从画中花径出发；按 R 回拱门，再按 G 可走完全程。

[白石庄园](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=day#manor) · [清晨花径](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=morning#postcard) · [落日花坡](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=gold#slope)

## 操作

- **WASD** 行走，拖动画面环顾，**Shift** 快走，**G** 沿小径漫步或停下。手机用左侧摇杆，拖动右侧画面转身。
- **E** 在花匠旁邀请小伙伴同行，或送它回去；**T** 换时辰；**R** 回入口；**P** 存图；**V** 隐藏界面。右下角山峰图标可跳到任一机位。
- 页面开始前不会自动出声。点击页面后播放 `BGM_131`，**M** 或音符按钮暂停。在线版读取同源的原存档，离线直接打开仍可漫游，但不播放音频。
- 可用 `?time=morning|day|gold|dream|night` 选择时辰；`?clean=1` 隐藏界面。机位是 `#gate`、`#slope`、`#vine`、`#friend`、`#bridge`、`#stream`、`#postcard`、`#manor`、`#grove`、`#ridge`、`#end`。

## 萤暮

普通时段仍可切回，只有“萤暮”使用幻境特效。靠近金铃藤门，金绿光线沿藤蔓逐段亮起；走到桥边，溪面出现随流纹折射的萤潮；进入玻璃圆亭，可以从四周看悬浮的星图和黄铜天球仪。脚步亮纹留在地面后淡去。减少动态效果的系统设置会关闭脚步亮纹并减弱旋转。

[藤门](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=dream#vine) · [溪边](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=dream#stream) · [玻璃圆亭](https://vinci-217.github.io/mole-world/previews/mole-stone-light/?time=dream#end)

## 美术验收

[本项目的画风调试技能](.agents/skills/meadow-lookdev/SKILL.md)包含固定机位验收脚本和灯光、材质、镜头检查。源自 [Three.js 游戏技能](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/three-webgl-game/SKILL.md)的做法已在本项目验证，未添加第三方运行时依赖。[已找回的首版](https://github.com/Vinci-217/mole-world/blob/bd64b3a9e9a2772eb8a26d200d2e83812e73568b/index.html)提供花树和草地的源码及视觉对照；未覆盖现有步行、音频和互动。

## 首版与欧式花谷如何合在一起

- 近景花树从[首版 garden.js](https://github.com/Vinci-217/mole-world/blob/bd64b3a9e9a2772eb8a26d200d2e83812e73568b/src/garden.js)的树干、根系、分枝和成簇花冠移植，而不是沿用上一轮花树模型。草地继承首版的大色块和土路过渡，再贴合现有坡面与步行路线。
- 保留新版的欧式主宅、石桥和玻璃圆亭，在更清透的白天渲染中重新摆好前、中、远景。首版湖岸的睡莲模型做法也用于这个花谷的浅水区域。
- 页面标题沿用首版题字；字体许可证随源文件和成品提供。新版原声仍读取仓库已有的页游曲，不覆盖首版自身的配乐。

## 制作

先做欧洲庄园概念图，再把屋顶、拱券、花房、植被、石材、色光与颗粒分开落实到 3D。参考页游的巨型藤蔓拱门也另建成三维地标。概念图只做构图和材质参考，不作为背景贴进游戏。角色是原创网格，以图像参考做造型，不包含官方模型。

在 `src` 运行 `npm ci` 后执行 `npm run build`，重新生成根目录 `index.html`。网页可用支持 WebGL 2 的浏览器直接打开，不需要 Node 环境。参见 [资料来源](REFERENCES.md)。

![白石庄园概念图，非实时截图](art/white-manor-concept.webp)
