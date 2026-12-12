---
name: meadow-art-direction
description: 神秘花海的 3D 美术指导与独立审片。需要决定构图、光影分区、植被疏密、石路质感或比较新旧版本时使用。截图与浏览器功能测试另见 meadow-lookdev。
---

# 神秘花海 · 从画面反推改动

**先读画，再看参数。** 保留初版「暗树框景、石路引向门、亮天托屋顶」的视线顺序，不复制高饱和粉色。不要把新旧两种布局当作同机位的亮度对照。

## 两轮看图

1. 用[同机位采集](../meadow-lookdev/SKILL.md)比较基线与候选。锁视口、镜头、时辰、动画相位和画质。以玩家入口为准，横竖屏各自对比，不能把横图裁成竖图。请未参与调参的人先看打乱顺序的图，指出第一眼看到哪里、下一步往哪走；允许判平或保留旧版。
2. **先缩到约 200 像素宽，去色看大形。** 在晴昼看下表。若不确定，取同材质亮、暗区各一个避开缝线的小框，对照两版的显示灰度中位数；保留位置和原图。这个差值只辅助解释，不能代替审美判断，也不是灯光功率比。
3. **再回到原尺寸和彩色动态画面。** 朝前走、左右转，看遮挡、接触阴影、闪烁和反光。清晨与斜阳查低角度阴影，萤暮与星夜查亮点是否吞掉花、路或人物的轮廓。

| 机位 | 应看清什么 | 失败时先改哪里 |
| --- | --- | --- |
| `postcard` | 花树下有阴凉，石路穿过草坡直指门洞 | 若只有一段路融入草地，先分开石顶和草肩的局部明度；不要全屏加曝光。 |
| `gate` | 拱门像近景画框，桥与远庄园能分开 | 避免远花与前景同样锐亮。花簇之间留草地，树冠分大块明暗，边缘才用碎叶破形。 |
| `bridge` | 同一桥面有阳光和天光，暗部还能看见石缝 | 查主光方向和补光；斜纹先查法线、阴影覆盖与偏移，不用大范围模糊遮盖。 |
| `stream` | 桥拱下有厚度，波光不盖过桥的轮廓 | 先隔离水面高光和反射，再决定是否调整全局光。 |

低头看路时，分开检查石块轮廓、石脚窄暗缝和真正投影。泥土应偶尔盖住石边；路肩用断续草舌过渡，别让每块石头都带同样的暗圈。走远后细节应合成一条路，而不是一串发亮的点。

每轮只追一个可见问题，记录「机位与时辰 → 看见的差异 → 保留或退回的理由 → 还未验证的情况」。若只看过静帧，不声称已验证动态。

## 方法出处

以下为思路参考，本文件为项目独立编写，不打包第三方技能、示例代码或素材。

- [Stefano Ferrao · Art Director](https://github.com/stefanoferrao/art-director-skill/blob/main/art-director/SKILL.md)（[MIT](https://github.com/stefanoferrao/art-director-skill/blob/main/LICENSE)）：缩图看轮廓、独立审片。
- [ForgeSkills · GameDev Lighting](https://github.com/sekaikx/ForgeSkills/blob/main/skills/gamedev-lighting/SKILL.md)（[Apache-2.0](https://github.com/sekaikx/ForgeSkills/blob/main/LICENSE)）：从已知形体判断主光与补光，不照套预设。
- [Epic · Stylized Rendering Landscape](https://dev.epicgames.com/documentation/unreal-engine/stylized-rendering-landscape?application_version=4.27)：参考旧示例的草、岩、路分层思路，不移植引擎节点。
- [Three.js · Shadows](https://threejs.org/manual/pages/shadows.html)：核对定向光阴影覆盖、清晰度和渲染成本。
