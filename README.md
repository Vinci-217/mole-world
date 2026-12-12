# mole-world

第一人称 Three.js 漫游。打开根目录的 `index.html` 进入神秘花海。支持 WebGL 2 的浏览器可运行，模型、字体、缩略图和音乐都已打包在页面里。仅回忆页的外部资料链接需要联网。

如果浏览器限制本地文件，请在项目根目录执行 `python3 -m http.server 3000 --bind 127.0.0.1`，再打开 [前哨站](http://127.0.0.1:3000/#outpost)、[拉姆学院](http://127.0.0.1:3000/#academy) 或 [花海](http://127.0.0.1:3000/#meadow)。

![前哨站](src/7.jpg) ![拉姆学院](src/8.jpg)

## 先试这几处

- 在花海点左边的拱门，来到前哨站。点布告栏读一位老玩家对 2009 年暑假的回忆。点正中的铁闸，再点门洞，走进黑森林。
- 点林中蓝色晶石唤醒萤火，从石门到神秘湖。试着看一看木栈桥下的倒影。点帆船翻开迁徙的故事。
- 从前哨站的营帐或花海的小屋前往拉姆学院。点风车叶片、蓝色星球和布告栏。
- 从学院的木门进广场，再去城堡大厅，或逛商店街、上雪山。商店只有外景。场景之间按点击切换，游览路线为本项目设计。

## 操作

- 拖动视角，滚轮变焦。WASD 或方向键移动，Shift 加速。触摸屏用左下角摇杆。
- 点小星光互动。G 选地点，B 读回忆，1 到 4 切换观景点，R 回到起点。下方自动漫游只在当前场景中移动。
- T 切换时间，M 播放原创配乐《花径来信》。右键音乐图标、按 O 或拖入本地音频可临时替换音乐，文件留在本机。
- P 保存无界面图片，F 全屏，H 隐藏界面，Esc 恢复或关掉回忆页。

## 范围与资料

这是非官方的原创场景漫游。历史内容采用简短转述及游览随笔，未收录游戏原画、角色模型或原声。前哨站的布局没有可核实的同期全景作为依据。未包含完整的游戏、任务系统和原版地图。

- [玩家的黑森林回忆](https://www.bilibili.com/read/cv124329)
- [学院开学画面](https://www.zhihu.com/question/376670442/answer/1055191482)
- [世界观资料](https://zh.moegirl.org.cn/摩尔庄园/世界观)

## 开发

Node.js 20 以上，在 src 下执行 `npm ci` 和 `npm run build`，生成根目录的单文件页面。src/index.html 是构建模板。

- garden.js、props.js、surround.js 管理公共模型、材质、光照、场景切换和镜头位置。
- outpost.js、academy.js、lake.js、places.js 构造场景。archive.js 管理交互、资料链接与回忆页，walk.js 管理镜头、输入与渲染循环。
- 0.jpg 至 8.jpg 为场景缩略图。音频制作脚本 music.py 需要 NumPy 和 SciPy，重新构建页面时直接使用 bloom.mp3。
- 浏览器回归测试可在启动上述本地服务器后，在 src 下安装可选依赖 `npm install --no-save --package-lock=false playwright`，再执行 `CHROMIUM=/usr/bin/chromium WALK_URL=http://127.0.0.1:3000/ node checks.js`。可按需替换浏览器路径。
- Three.js 与 Ma Shan Zheng 字体许可见 src/Three-LICENSE.txt 和 src/OFL.txt。
