# 神秘花海 · 花间漫游 R5

这是一个独立绘制、可以自由走动的 Three.js 户外花园。直接用支持 WebGL 2 的浏览器打开 **index.html** 即可试玩，或将 index.html 和 Three-LICENSE.txt 一起放入静态网页目录。演示页面无外部请求，不需要 Flash 或联网。

## 从哪里开始

- 先点 **花拱** 或按 **1**，抵达后继续按 **W** 穿过藤蔓。走到另一侧后，可以转身看看脚边的花和身后的屋顶。
- 点 **小屋** 或按 **2**，沿高地走到秋千和院门。点 **大花** 或按 **3**，从上方观察花瓣和花蕊。
- 点地面或 WASD / 方向键移动；拖动转身、滚轮或双指缩放。全景中的蓝蝶表示当前位置。
- **V** 切换全景与视线高度；**Esc** 可停止自动行走；**R** 回到起点；**H** 隐藏与恢复界面。触屏可点右上角恢复。
- 花拱通往同一场景的花坡，不会跳转换图。小屋只做了外观，不含室内、人物、音乐和联网服务。模型、花草、笔触和光影是独立制作的，不是游戏原画或其他受保护的音画资源。

## 技术说明

- terrain.mjs：可行走的地表、树冠、石径、种子头、悬蔓与大花；foliage.mjs：叶簇笔触和贴地材质。
- meadow.mjs：拱后花坡与前院花带，按局部风向、斜坡和空隙生长的几何花瓣、叶片和茎。
- landmarks.mjs：手工造型的藤拱、花杯、花粉、小屋、秋千、路牌与螺旋贝壳；含步行碰撞。
- pigment.mjs 和 sky.mjs：光照、阴影、天空及蓝蝶；air.mjs：带深度测试的花粉与振翅粉蝶，均在三维空间中。
- navigation.mjs、walk.mjs、viewer.html：地面拾取、避障、镜头、输入和界面。开启减少动态效果时取消自动镜头过渡和环境动画；软件光栅化仅在交互时刷新。
- 开发环境：Node.js 20+，在源码目录执行 npm ci、npm run build 和 npm test。构建输出为 index.html，包含 Three.js 的许可。
- 浏览器验收：安装 Python playwright 包并用 BROWSER_BIN 指向 Chromium，执行 python verify.py desktop、python verify.py mobile、python verify.py walk。这些测试不代表真实手机、Safari 或独立显卡上的帧率。
- 静态几何检查：node qa/solid-clearance.mjs . 扫描花拱和门口的步行净空；node qa/all-grounding.mjs . vine .01、node qa/all-grounding.mjs . cottage .01 繁花、node qa/all-grounding.mjs . cottage .01 风铃谷 按一厘米误差检查藤拱和两组花的连通性。该检查不覆盖动态变形和场景中的每一棵植物。
