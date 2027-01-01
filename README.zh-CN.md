<div align="center">

# 🧰 Magic Tools

**全能开发工具箱 —— 12 大分类、232 个实用工具，桌面 + Web 双端。**

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md)

![version](https://img.shields.io/badge/magic--tools-v2.34.0-007EC6?style=flat-square&labelColor=24292F) ![ci](https://img.shields.io/github/actions/workflow/status/freewu/magic-tools/ci.yml?style=flat-square&label=CI&labelColor=24292F&logo=githubactions&logoColor=fff) ![Tauri](https://img.shields.io/badge/Tauri-2-0E7490?style=flat-square&labelColor=24292F&logo=tauri&logoColor=fff) ![React](https://img.shields.io/badge/React-18-087EA4?style=flat-square&labelColor=24292F&logo=react&logoColor=fff) ![Ant Design](https://img.shields.io/badge/Ant_Design-5-0170FE?style=flat-square&labelColor=24292F&logo=antdesign&logoColor=fff) ![MIT License](https://img.shields.io/badge/license-MIT-4F46E5?style=flat-square&labelColor=24292F)

[下载桌面版](#-下载) · [在线体验](https://freewu.github.io/magic-tools/) · [提交 Issue](https://github.com/freewu/magic-tools/issues/new)

</div>

---

## ✨ 亮点

- **100+ 常用开发工具**，按 12 大分类组织：编解码、类型转换、加解密、值计算、格式化、图片、生成器、游戏、网络工具、运维工具、站长工具与实用小工具。
- **完整的密码学套件** —— 对称加密（AES / DES / 3DES / SM4 / ChaCha20 / Blowfish / Rabbit / RC2–RC6 / TEA / XTEA / XXTEA / 祖冲之 ZUC）、非对称（RSA / SM2 国密）、古典密码（凯撒 / 栅栏 / 维吉尼亚 / 希尔），以及 Cisco Type 7。
- **哈希与 MAC** —— MD5、SHA-1/2、SHA-3、Keccak、SM3、BCrypt、Scrypt、PBKDF2、HKDF、HMAC、CMAC、KMAC，以及 BCC / LRC / CRC 校验。
- **批量二维码 / 条形码** —— 一次生成多条并预览，桌面版一键选择文件夹导出全部 PNG。
- **本地运算、数据不上传** —— 所有计算都在设备本地完成，支持深色模式；左右两栏宽度可拖动调整。
- **随处可用** —— Windows / macOS / Linux 原生桌面应用，另有纯前端 Web 版免安装即用。

## 🧰 功能总览

> 顶部切换语言可阅读 **English** 与 **繁體中文** 版本。

### 🔐 加解密 *(23)*
AES 加解密 · RSA 加解密 · SM2 加解密 · SM4 加解密 · SM9 加解密 · 凯撒加解密 · 栅栏加解密 · 维吉尼亚加解密 · 希尔加解密 · Cisco Type 7 加解密 · DES 加解密 · Blowfish 加解密 · Rabbit 加解密 · RC2 加解密 · RC4 加解密 · RC5 加解密 · RC6 加解密 · ChaCha20 加解密 · 3DES 加解密 · TEA 加解密 · XTEA 加解密 · XXTEA 加解密 · 祖冲之序列密码

### 🧮 值计算 *(15)*
Hash 值计算 · HmacHash 值计算 · SHA3 Hash 值计算 · Keccak Hash 值计算 · BCrypt · Scrypt · PBKDF2 值计算 · CMAC 计算 · HKDF 计算 · KMAC 计算 · PPI计算 · 原码/反码/补码计算 · BCC 校验 · LRC 校验 · CRC 校验

### 🔄 编解码 *(13)*
Base64 编解码 · URL 编解码 · Unicode 编解码 · Punycode 编解码 · UUencode 编解码 · XXencode 编解码 · BCD 编解码 · 摩斯码编解码 · JWT 编解码器 · HTTP Basic Auth 编解码 · BaseX 编解码 · Base58 编解码 · Gzip 编解码

### ⚖️ 类型转换 *(21)*
时间戳转换 · 颜色格式转换 · 进制转换 · 树形和路径转换 · GPS坐标转换 · 经纬度格式转换 · IP 转换(IPv4/IPv6 ↔ 十进制/十六进制/二进制) · 下载链接转换 · JSONL 转换 · 人民币大写 · 字节转换 · 中文拼音 · 温度转换 · 距离转换 · 配置转换 · 字幕格式转换 · 速度转换 · 容量转换 · 面积转换 · 重量转换 · 罗马数字(阿拉伯数字 ↔ 罗马数字, 1 - 3999)

### 🛠️ 格式化 *(12)*
Markdown 编辑器 · 即时渲染 Markdown 编辑器(Vditor: 即时渲染/分屏/所见即所得三种模式, KaTeX 公式, 导出 .md 与自带样式的 .html) · Mermaid 编辑器(实时预览, 内置 30+ 图形类型示例, 导出 SVG/PNG/WebP) · 思维导图(Markdown 大纲转 markmap 交互式导图, 折叠层级/缩放平移, 配色与字号, 导出 SVG/PNG/WebP) · JSON 格式化 · JSON5 格式化 · JavaScript 格式化(美化/压缩/混淆加密/解密还原) · SQL 格式化 · XML 格式化 · HTML 格式化 · SVG 格式化 · 中英文自动排版

### 🖼️ 图片 *(19)*
Base64图片 · ASCII 图片 · 代码截图 · ICO 生成 · App Icon 生成 · 图片主题色(合并相近色 + 占比) · 图片分割(2/3/4/6/9 份) · 图片调整(按比例/按像素缩放 + 旋转 90°·180°·270°, PNG·JPEG·WebP) · 图片水印(文字/logo, 九宫格·平铺 + 旋转·透明度) · 占位图片 · Shield Badge 生成 · 图片负片(可调强度反相) · 图片黑白化(灰度/二值, 支持大津法自动阈值) · 图片锐化(USM 半径/强度/阈值) · 图片取色(放大镜 + HEX/RGB/HSL, 历史色) · 图片转 SVG(位图描线为矢量, VTracer 彩色分层/黑白二值, 13 项参数 + 7 组预设) · 像素图(图片转像素风: 快捷配置「人像照片 / 游戏素材 / 抽象创作」, 像素块平均 + 灰度 + 调色板量化 + 4×4 Bayer 抖动; 自适应 16~256 色与经典主机色板 NES·PICO-8·Game Boy·C64·CGA·ZX·SMS·MD·SFC) · GIF 拆解(载入 .gif 后逐帧查看: 动画预览支持播放/暂停与倍速, 帧列表可全选/反选, 导出选中帧为逐帧 PNG (桌面版按「GIF 文件名/帧序号」写入文件夹), 也可拼成精灵图 (行列数与间隔可调)) · GIF 生成(把多张图片按添加顺序合成动画帧, 可用上移/下移/反转调整顺序; 画布宽高尺寸模式, 帧延时可一键应用到全部帧, 循环次数 (0 为无限循环), 最大颜色数, 抖动, 背景透明; 用 modern-gif 在本地编码, 生成后先预览确认再保存, 图片不会上传)

### 🎲 生成器 *(16)*
二维码生成(批量, logo/标签) · 条形码生成(CODE128/EAN/UPC/CODE39/ITF/MSI/Pharmacode) · 密码生成(强度分析) · OTP 密码生成器(TOTP/HOTP, 二维码导出) · 数据生成(JSON/CSV/SQL) · 点阵字生成器 · 数独生成器(4/6/9 宫格, 唯一解, A4 打印) · 字帖生成器(米字格/田字格/回宫格/作文格, A4 打印) · Cron 规则生成(解析 + 下次运行时间) · .gitignore 生成(60+ 现成模板: 语言/框架与工具/编辑器/操作系统, 技术栈一键组合, 自定义追加, 跨模板自动去重) · 白板(Excalidraw 无限画布: 图形/箭头/文字/手绘, 本地自动保存, 导出 PNG/SVG/画布文件 —— 不联网、无协作) · 聊天生成器(9 种平台风格: 微信/QQ/Slack/Telegram/Discord/WhatsApp/LINE/钉钉/飞书, 手机或桌面窗口预览, 文字/图片/语音/时间分隔四类消息, 微信另支持红包/转账卡片, 可设置聊天标题、昵称、头像、免打扰与手机状态栏, 导出 PNG) · 拼豆图纸 (上传图片生成拼豆图纸: 6 种品牌色卡 (MARD / COCO / Artkal / Artkal Mini / Perler / Hama)、图纸豆数、用色数限制、CIEDE2000 感知匹配、抖动、自动去背景、亮度/对比度/饱和度、画笔/橡皮/换色/魔棒与撤销重做、熨烫用的镜像预览、总豆数/成品尺寸/拼豆板统计, 导出可打印 PNG 与色号/用量 CSV) · 假装开会 (三套会议软件界面 —— 腾讯会议 / Zoom / Microsoft Teams：假参会者头像与名牌、随机高亮的发言者、走动的计时器、会逐条到来的聊天消息、参会者列表、假共享屏幕幻灯片、沉浸全屏 (Esc 退出)、自己的画面可用摄像头或上传照片代替、可合成背景人声营造“办公室很忙”氛围) · 奖状生成器(12 套内置矢量底图模板: 横向 / 竖向各 6 套, 证书标题 / 获奖者 / 荣誉名称 / 事迹描述 / 颁发单位 / 日期可自定义, 点击预览文字可直接编辑并与表单双向同步, 可上传自定义底图、印章图片或自动生成红色圆形文字印章, 导出高清 PNG 或 A4 打印) · 舒尔特方格 (3×3–7×7 数字 / 字母随机方格, 在线计时训练、错误计数与按组合保存的最佳成绩, 隐藏已点击 / 中央注视点辅助, 支持打印每页 1 / 2 / 4 张独立随机 A4 练习纸)

### 🎮 游戏 *(10)*
2048(4×4 / 5×5 / 6×6 棋盘上合并数字, 方向键 / WASD / 滑动操作, 可撤销最近 20 步, 最高分按棋盘分别记录, 达到目标后还能继续挑战, 桌面版与 Web 版都能玩) · 俄罗斯方块(10×20 经典下落方块: 方向键 / WASD 移动, X·Z 双向旋转, 空格硬降, C 暂存, 7-bag 随机器 + 3 个方块预览, 幽灵方块落点提示, 贴墙自动微调; 软降 / 硬降计分, 一次消 1~4 行按等级翻倍计分 (每消 10 行升级, 等级越高下落越快), 记录最高分, 支持全屏) · 扫雷(经典排雷: 初级 9×9/10 雷、中级 16×16/40 雷、高级 30×16/99 雷, 也可自定义宽高与雷数, 首点及 3×3 邻域必定无雷, 右键 旗 → 问号 → 空 循环标记, 双击 / 中键一键连开, 触屏长按插旗, 每种棋盘分别记录最快通关用时, 三档格子大小, 计时与全屏) · NES 模拟器(用 jsnes 核心在本地跑 .nes 游戏: 拖入或选择文件即可开始, 显示卡带 Mapper / PRG / CHR / 制式 / 镜像 / 电池存档, 虚拟十字键, 支持 USB / 蓝牙手柄, 键位可逐个重绑, F5 / F8 快速存读档 + .nesstate 存档导入导出, PNG 截屏, 0.5×~2× 倍速与音量调节, 暂停 / 重置 / 全屏, 全屏时画面底部浮出虚拟按键 (可关 / 可调透明度, 按下有动效)) · Sega 模拟器(用 Genesis Plus GX 的 WebAssembly 核心 + EmulatorJS 4.2.3 在本地跑 Mega Drive / Genesis、Master System、Game Gear 游戏: 选择或拖入 .md / .bin / .gen / .smd / .sms / .gg 文件 (也支持 .zip / .7z 压缩包自动解压), 按扩展名自动判定机型, 显示机型 / 文件大小 / 核心版本, 默认音量与自动全屏可设, 支持即时存档与按 ROM 名记忆电池存档, 键盘键位可逐个重绑 (点一下按键再按新键, 存本机, 运行中即时生效), 画面上的半透明虚拟按键 (透明度可调, 按键按下有动效), 手柄支持, 全屏, 完全离线运行) · 贪吃蛇(经典 20×20 贪吃蛇: 四档速度与四档尺寸, 记分与设置都在棋盘上方, 可开穿墙与 12 格固定障碍, 限时 9 秒的金苹果 30 分, 方向键 / WASD 转向 (带转向队列), 手机滑动棋盘或点屏幕方向盘, 音效用 Web Audio 现场合成, 最高分存本地, 支持全屏, 桌面版与 Web 版都能玩) · 数独(4×4 / 6×6 / 9×9 数独: 四档难度, 题目本机随机生成且保证唯一解, 支持候选标记、提示、撤销与重复数字标红, 按规格与难度记录最佳用时, 计时与自动存档, 键盘 + 鼠标 / 触屏操作, 全屏)

### 🌐 网络工具 *(30)*
IP 子网计算器(网络/广播/掩码/可用范围与二进制) · 子网划分工具(按前缀或子网数拆分) · 子网速查表(prefix / mask / wildcard / 主机数) · 通配符掩码计算器 · ACL 规则助手(通配符匹配与 ACL 生成) · MAC 地址处理(格式转换与厂商前缀) · VLAN ID 校验(1-4094 与保留 ID) · VLAN 规划工具(按部门分配 ID / 名称 / 网段) · 路由汇总计算器(多网段合并为最短前缀) · 掩码批量转换(prefix / mask / wildcard / hex 批量互转) · AS 号校验(公网 / 私网 / 保留) · 掩码二进制可视化(逐位展示网络位与主机位) · IP 地址排序(混合 IPv4 / CIDR 排序去重) · VLSM 规划计算器(按主机数分配变长子网) · IPv6 子网计算器(压缩 / 展开与子网划分) · IP 协议号查询(ICMP / TCP / UDP 等) · CIDR 地址空间可视化(按块展示占比) · 路由优先级对比(华为 / 思科等路由协议优先级) · 子网比特可视化 · VLAN 隔离可视化(同 VLAN / 跨 VLAN 通信) · 报文头部可视化(以太网 / IP / TCP / UDP) · 掩码数轴可视化 · 路由路径绘图器(逐跳路径与掩码) · MTU 分片可视化(分片偏移 / DF) · 端口速率双工看板(速率 / 双工 / 自协商兼容) · 公网/私网 IP 判断 · IPAM 地址规划器(已用 / 空闲 / 冲突与下一可用子网) · DHCP 地址池规划器(网关 / 地址池 / 排除范围 / 可用数) · DNS 记录校验器(A / AAAA / CNAME / MX / TXT 等) · 网段重叠批量检测器(多 CIDR 冲突检测)

### 🛠️ 运维工具 *(37)*
Chmod 权限 · iptables 规则(日常场景一键生成: 开放端口 / 封禁 IP / 封禁网段 / 端口转发; 也可解析已有规则或按表单生成命令, 支持 iptables-save) · tc 规则(HTB / TBF / netem 限速与弱网模拟, 入口限速走 ifb) · 带宽时延积计算(带宽 × RTT 算链路上在途数据量, 给出在途包数与建议 TCP 窗口 2 × BDP, 超 65535 字节时给 RFC 7323 窗口缩放系数与 tcp_rmem 建议值) · NVR 存储计算(按码率 × 每天小时数 × 保存天数 × 路数 + 冗余百分比估算录像容量, 给出总容量与所需硬盘数量 / 余量, 内置 720P~4K 的 H.264 / H.265 码率参考表, 点码率即套用) · RAID 容量计算(RAID0/1/5/6/10/50/60 与 JBOD: 可用容量 / 裸容量 / 利用率 / 校验盘 / 容错能力, 折算系统内 TiB, 含最少盘数、偶数盘与完整分组校验, 同级对比表与级别对照表) · nginx 配置(静态站点 / SPA / PHP / 反向代理, 含 TLS、gzip、静态缓存、限流、防盗链, 直接生成 vhost 配置文件) · htpasswd 生成 · 配置生成器(华为 / 华三 / 思科 等设备接口、VLAN、路由、ACL 与 NAT 模板一键生成) · 磁盘水位预估(按当前使用量与日均增长推算触线 / 写满时间并反推扩容容量) · SSH 密钥生成器(Ed25519 / RSA 2048-4096 / ECDSA P-256·P-384, 本地生成 OpenSSH 私钥、公钥与指纹) · Systemd Unit 生成器(service / timer / socket 模板与安装命令) · Umask 权限计算(八进制 / 符号权限与文件、目录结果及预设) · LVM 规划计算器(按磁盘与 PE 规划 VG / LV 并生成 pvcreate / vgcreate / lvcreate 命令) · Sysctl 参数生成(场景预设、sysctl.d 配置与 sysctl -w 命令) · Fstab 生成与校验(模板、语法与挂载点检查、备份及 mount -a 命令) · sshd_config 生成器(安全加固预设、配置片段与 sshd -t 校验命令) · 文件系统配额估算(ext4 / xfs 容量与 inode 双线估算、setquota / xfs_quota 命令) · lsblk 解析器(解析树形输出, 标出未格式化 / 未挂载设备并给出逐设备排查命令) · dmesg 关键字过滤(OOM / IO / 链路 / 调用栈等分组、级别筛选、去重与 grep 命令生成) · 备份窗口与 RPO/RTO 计算(压缩去重后的有效数据量、全量 / 增量 / 差异备份耗时、实际 RPO / RTO、恢复链、窗口占用、最低带宽与保留容量，附 3-2-1 自查) · 磁盘 IOPS 计算(HDD / SAS / SATA SSD / NVMe 基线，RAID 读写并行度与写惩罚，混合随机 IOPS、顺序带宽与重建时间) · fail2ban 配置生成(sshd / Nginx Jail 预设、封禁策略与累进封禁、ignoreip 白名单、风险检查与校验 / 部署 / 解封命令) · 防火墙规则生成(iptables 与 nftables 脚本，默认策略、SSH 限速、端口 / 范围 / 来源 / 协议规则、ICMP 与丢弃日志、风险检查及持久化命令) · K8s 节点与 Pod 资源规划(节点规格、预留、DaemonSet、Pod Requests / Limits / 副本数、单节点可调度 Pod、最少与建议节点数、利用率与风险建议、Deployment YAML) · 日志容量与保留估算(每日日志量、节点、压缩、副本、开销、分片与保留天数；集群容量、节点数、Elasticsearch ILM / logrotate / Loki 配置与风险检查) · sudoers 配置生成(用户或用户组、生效主机、Runas、命令白名单或 ALL、NOPASSWD / NOEXEC / SETENV / LOG_INPUT 选项、风险检查、visudo 校验与部署命令) · ss / netstat 输出解析(解析 ss 与 netstat 输出，统计监听端口、连接状态分布、远端连接与进程占用，标出监听在通配地址的高危端口，支持按状态 / 端口 / IP / 进程筛选并导出 TSV) · 网卡 Bond / Bridge / VLAN 配置生成(生成 Linux bond 模式、bridge 端口与 VLAN 子接口配置，含冲突校验与 nmcli / netplan / ifcfg / systemd-networkd 四种格式输出) · netplan 静态 IP 配置生成(多网卡 Netplan YAML，支持 IPv4 / IPv6 多地址、默认网关、DNS 与静态路由及校验) · Prometheus 存储容量估算(按活跃序列数、采集间隔、每样本字节、保留天数与磁盘余量估算 TSDB 磁盘需求与写入速率，生成启动参数、记录 / 告警规则与分析命令) · auditd 审计规则生成(文件 watch、syscall 与特权规则、全局控制项、风险检查与 augenrules / ausearch / aureport 命令) · Docker daemon.json 生成(数据目录、日志驱动与轮转、网桥地址池、镜像加速、资源限制与安全选项，附带 JSON 校验) · Swap / ulimit 规划(按内存与场景规划 Swap 与 swappiness，按并发连接推算 nofile / nproc，输出 sysctl / limits.conf / systemd 限制并做风险检查) · 服务器并发与带宽估算(按日均 PV、单请求大小与峰值系数估算峰值 QPS、并发、带宽与服务器台数，附 Nginx / Tomcat 调优与压测命令) · 端口规划表生成(整理服务、协议、端口范围、节点与暴露范围，检测端口冲突与公网高危暴露，导出 Markdown / CSV) · TLS 安全配置生成(Nginx / Apache 现代 TLS 1.2 / 1.3 档案、加密套件、HSTS、OCSP Stapling、HTTP/2、mTLS 与校验命令)

### 🌐 站长工具 *(13)*
HTML 标签去除 · 浏览器指纹 · CSR 申请文件(本机生成 RSA 私钥 + PKCS#10 请求, 支持 SAN) · URL 提取 · Cookie 分析 · UA 解析器 · Sitemap 检查 · 关键词密度 · 网页TDK信息检测 · DNS 查询(仅桌面版) · Whois 查询(仅桌面版) · MTR 查询(仅桌面版: traceroute + ping, 逐跳丢包/RTT/抖动) · robots.txt 生成

### 🧩 其它 *(23)*
CSS 配色 · 行数统计 · 正则表达式 · 文件比较 · 格子纸(可打印方格 / 点阵 / 横线纸, A3·A4·B5·B6) · 键盘按键信息 · ASCII 文字 · CIDR 计算器 · WebSocket 调试 · 提词器(调速/淡入淡出/逐行高亮/阅读基准线可开关、自定义颜色并上下调整位置/全屏, 开始前可先倒计时, 空格 开始·暂停·取消倒计时, 默认值可在设置里改/页面一键保存) · BOM 检查(检测 / 去除 / 添加 UTF-8·UTF-16·UTF-32 BOM, 编码推测与文本预览) · 节拍器(20~300 BPM, 拍号与拍内细分, 3 种音色 + 音量, 开始前预排拍倒计时, 全屏闪烁圆点, 连击测速) · 屏幕录制(浏览器专享: 采集屏幕/窗口/标签页, 可选系统声音与麦克风, 帧率·码率·分辨率可选, 一键保存 WebM/MP4) · 二维码解析(上传/拖拽/粘贴二维码图片, 用 jsQR 读出内容: 网址·WiFi 配网·名片·邮件·电话·短信·坐标·动态口令, 结构化字段展示, 预览图上框出二维码位置, 反色策略可调, 本地历史记录) · 敏感词检测(Aho–Corasick 扫描, 通用/小红书/微信公众号三套词库: 危险等级、命中位置与替换建议, 一键打码与报告导出, 宽松匹配可揪出「微 信」这类绕过写法) · 番茄时钟(专注/短休/长休循环, 5 种内置合成提示音或指定自己的音频文件, 提示音可设重复次数, 弹窗通知桌面端用系统弹窗, 时钟背景与专注/休息数字配色可调, 背景可换成自己的图片, 全屏支持空格/回车 开始·暂停) · Zip 压缩(拖拽文件或文件夹并保留目录层级, 压缩级别 0~9, 自定义包名, 重名自动加序号, 显示压缩前后体积) · Zip 解压(条目列表按大小/时间展示, 全选/反选, 文本与图片在线预览, 按包内层级解压到指定目录, 单个条目也可直接下载, 中文文件名编码 auto/UTF-8/GBK/Big5) · 码率体积计算(按视频/音频码率、时长与封装开销估算文件体积, 或按目标体积反推可用视频码率; 内置 5 个常用档位与参考表, 体积自动在 GB/TB 间切换并给出 GiB 折合值, 附公式与常见问题) · 媒体轨道信息(读取视频文件的容器索引, 列出各条轨道: 类型、编码、分辨率、帧率、码率与语言; 支持 MP4/MOV/MKV/WebM, 识别 BT.2020·PQ·HLG 并标注 HDR, 可复制文本信息, 只在本机读取不上传) · 字幕时间轴偏移(给整条字幕时间轴加减同一个偏移量, 支持 SRT / VTT / ASS / SSA, ±0.5 / ±1 / ±5 秒快捷按钮, 起点负数截到 0 并报告删除条数, 保持原格式与 BOM, 可预览与下载, 全程浏览器本地处理) · 大模型显存(推理与训练显存估算, 内置 10 个模型预设, 权重与 KV Cache 精度、上下文长度、并发、TP 多卡切分, 单卡档位适配与 80 GB 卡最大并发, 附公式与经验提示, 本地记住上次输入) · 景深计算器(7 种画幅与对应弥散圆、33 个焦距、11 档光圈、对焦距离支持快捷档位, 输出超焦距 / 近景深点 / 远景深点 / 总景深范围, 画幅表可点击切换, 附公式与说明)

> 另有内置页面：**应用中心**(支持按应用名 / 分类名搜索 + 分类筛选)、**我的收藏**(常用工具集中收藏, 悬浮入口可拖到任意位置)、**帮助与更新日志**、**设置**。

## 💻 下载

| 平台 | 安装包 | 说明 |
| --- | --- | --- |
| Windows | `MagicTools_x64.exe` | 单体免安装 exe（需要 WebView2，Win10/11 系统自带） |
| Windows | `MagicTools_x64-setup.exe` | NSIS 安装包，内置完整 WebView2 运行时（没有 WebView2 的机器也能安装） |
| macOS | `MagicTools_macOS-universal.zip` | 通用包（Apple Silicon + Intel） |
| Linux | `MagicTools_amd64.AppImage` | AppImage |

👉 **[前往 Releases 下载最新版](https://github.com/freewu/magic-tools/releases/latest)**

**Web 版**：无需安装，直接访问 [freewu.github.io/magic-tools/tools](https://freewu.github.io/magic-tools/tools/)。支持 URL 追加 `?lang=` 参数指定语言供外部深链跳转（如简体文档跳转 `?lang=zh-CN`、English 文档跳转 `?lang=en`，也支持 `cn` / `tw` / `en` 短写）。

## 🛠 技术栈

| 层 | 选型 |
| --- | --- |
| 桌面框架 | [Tauri 2](https://tauri.app/)（Rust） |
| 前端 UI | [React 18](https://react.dev/) |
| 组件库 | [Ant Design 5](https://ant.design/) |
| 构建 | Vite 8（Rolldown） |
| 任务执行 | [just](https://github.com/casey/just) |

其他组件：CryptoJS、js-base64、color-convert、SQL Formatter、highlight.js、base-x、pinyin-pro、js-ini、yaml、toml-patch、deepmerge。

## 📦 项目结构

```
magic-tools
├── src-tauri/            # Tauri 2 主进程 (Rust): 窗口/托盘/外链/配置
├── src/                  # React 前端
│   ├── App/              # 工具集合 + 应用壳: 新增目录后需登记到 index.tsx 的 list (见下)
│   │   ├── index.tsx         # 工具注册表 (list) + 应用壳: 侧边栏菜单生成 (genMenuList) + 内容区
│   │   ├── app-modules.ts    # 构建期用 import.meta.glob 静态收集 (替代 webpack context 动态导入)
│   │   ├── app-i18n.ts       # 应用注册表: appNameOf() 等取各工具/固定页三语名称
│   │   ├── lang-packs.ts     # 汇总各工具 lang.ts 的默认语言包 (default 导出)
│   │   └── <工具>/           # 每工具一个目录 (当前 232 个, 清单见下) — 两步注册
│   │       ├── define.tsx    # 注册元数据: AppName(zh-CN 默认名) / Icon / Type(分组)
│   │       ├── index.tsx     # 工具页面组件 (默认导出, 懒加载)
│   │       ├── lang.ts       # 默认语言包 + 三语词条 (zh 短语即 key, 值=[zh-TW, en]) + 本地取词函数
│   │       ├── lib.ts        # 纯函数逻辑, 页面与单测共用 (绝大多数工具)
│   │       ├── lib.test.ts   # jest 单测 (182 个工具; 开发时用 `npm test -- src/App/<工具>` 只跑该工具)
│   │       ├── data.ts       # 选项/常量表与类型 (91 个工具)
│   │       ├── setting.tsx   # 设置中心内本工具的设置面板 (88 个工具)
│   │       └── intro.tsx     # About/说明 三语内容 (70 个工具)
│   ├── layout/           # 主框架: 侧边栏/内容区
│   ├── hook/             # 全局状态: 主题/应用上下文
│   └── lib/              # 通用工具库
├── docs/                 # 官网 (EN / zh-CN / zh-TW) + 截图
├── dist/                 # Web 构建产物 (部署到 GitHub Pages)
└── justfile              # 构建/打包/发布脚本
```

### `src/App/` 现有工具清单

[`src/App/`](src/App/) 下现有 **232** 个工具目录, 每个目录 = 一个工具, 由其中 `define.tsx` 声明。**新增工具需两步登记**：(1) 把目录名追加到 [`src/App/index.tsx`](src/App/index.tsx) 的 `list` 数组 (该数组决定侧边栏/应用中心菜单顺序与路由; `import.meta.glob` 只负责发现页面组件, 不决定菜单); (2) 把其 `lang.ts` 默认导出加入 [`src/App/lang-packs.ts`](src/App/lang-packs.ts), 名称与界面文案才能随语言切换。按下表 `Type` 分组列出 (与侧边栏/上方功能总览一致), 括号内为目录数。除下列公共文件外, 个别工具另有私有文件 (如 `AESCrypto/gcm.ts`、`Hash/sm3.ts`+`keccak.ts`、`CronRules/parse.tsx`、`Setting/setting-*.tsx` 等):

**🔐 加解密 *(23)*** — `AESCrypto` · `BlowfishCrypto` · `CaesarCrypto` · `ChaCha20Crypto` · `CiscoType7` · `DESCrypto` · `HillCrypto` · `RC2Crypto` · `RC4Crypto` · `RC5Crypto` · `RC6Crypto` · `RSACrypto` · `RabbitCrypto` · `RailFenceCrypto` · `SM2Crypto` · `SM4Crypto` · `SM9Crypto` · `TEACrypto` · `TripleDESCrypto` · `VigenereCrypto` · `XTEACrypto` · `XXTEACrypto` · `ZucCrypto`

**🧮 值计算 *(15)*** — `BCCCheck` · `BcryptCalc` · `CMACCalc` · `CRCCheck` · `ComplementCalc` · `HKDFCalc` · `Hash` · `HmacHash` · `KMACCalc` · `KeccakHash` · `LRCCheck` · `PBKDF2Calc` · `PPICalc` · `SHA3Hash` · `ScryptCalc`

**🔄 编解码 *(13)*** — `BCDCodec` · `Base58Codec` · `Base64` · `BaseXCodec` · `BasicAuthCodec` · `GzipCodec` · `JWTDecoder` · `MorseCodec` · `Punycode` · `URL` · `UUencode` · `Unicode` · `XXencode`

**⚖️ 类型转换 *(21)*** — `AreaConvert` · `ByteConvert` · `ColorConvert` · `ConfigConvert` · `DistanceConvert` · `DownloadLinkConvert` · `GPSConvert` · `LatLngConvert` · `IPConvert` · `JSONLConvert` · `NumberConvert` · `PinyinConvert` · `RMBConvert` · `RomanNumeral` · `SpeedConvert` · `SubtitleConvert` · `TemperatureConvert` · `Time` · `TreePathConvert` · `VolumeConvert` · `WeightConvert`

**🛠️ 格式化 *(12)*** — `CnEnSpacing` · `HtmlFormat` · `JSON5Formatter` · `JsFormatter` · `JsonFormatter` · `MarkdownEditor` · `MermaidEditor` · `MindMap` · `SQLFormatter` · `SvgFormat` · `VditorMarkdown` · `XmlFormatter`

**🖼️ 图片 *(19)*** — `AppIconGenerator` · `AsciiImageGenerator` · `Base64Image` · `CodeShot` · `GifGenerator` · `GifSplit` · `IcoGenerator` · `ImageColor` · `ImageColorPicker` · `ImageGrayscale` · `ImageNegative` · `ImageResize` · `ImageSharpen` · `ImageSplit` · `ImageToSvg` · `ImageWatermark` · `PixelArt` · `PlaceholderImage` · `ShieldBadgeGenerator`

**🎲 生成器 *(16)*** — `BarcodeGenerator` · `BeadPatternGenerator` · `CertificateGenerator` · `ChatGenerator` · `CopybookGenerator` · `CronRules` · `DotMatrixFont` · `FakeMeeting` · `GitignoreGenerator` · `MockData` · `OTPGenerator` · `PasswordGenerator` · `QRCodeGenerator` · `SchulteGrid` · `SudokuGenerator` · `Whiteboard`

**🌐 网络工具 *(30)*** — `IpSubnetCalc` · `SubnetTool` · `SubnetCheatSheet` · `WildcardMask` · `AclTool` · `MacTool` · `VlanCheck` · `VlanPlanner` · `RouteSum` · `MaskBatch` · `AsCheck` · `MaskBinary` · `IpSort` · `VlsmCalc` · `Ipv6Subnet` · `IpProtocol` · `CidrVisualizer` · `RoutePriority` · `SubnetBits` · `VlanVisualizer` · `PacketHeader` · `MaskNumberline` · `RouteDraw` · `MtuFragment` · `PortDuplex` · `IpCheck` · `Ipam` · `DhcpPool` · `DnsRecordCheck` · `CidrOverlap`

**🛠️ 运维工具 *(37)** — `AuditdRulesGenerator` · `BackupWindowCalc` · `BDPCalc` · `BondBridgeVlanGenerator` · `Chmod` · `ConfigGenerator` · `DiskIopsCalc` · `DiskWatermark` · `DmesgFilter` · `DockerDaemonJsonGenerator` · `Fail2banGenerator` · `FirewallGenerator` · `FstabGen` · `HtpasswdGenerator` · `IptablesRules` · `K8sResourceCalc` · `LogCapacityCalc` · `LsblkParser` · `LVMCalc` · `NetplanStaticIpGenerator` · `NVRCalc` · `NginxConfig` · `PortPlanningGenerator` · `PrometheusStorageCalc` · `QuotaPlanner` · `RAIDCalc` · `ServerConcurrencyCalc` · `SsNetstatParser` · `SSHKeyGen` · `SshdGen` · `SudoersGenerator` · `SwapUlimitPlanner` · `SysctlGen` · `SystemdGen` · `TcRules` · `TlsSecurityConfigGenerator` · `UmaskCalc`

**🌐 站长工具 *(13)*** — `BrowserFingerprint` · `CSRGenerator` · `CookieAnalyzer` · `DnsQuery` · `HtmlStripText` · `KeywordDensity` · `MtrQuery` · `RobotsTxtGenerator` · `SitemapCheck` · `UrlExtract` · `UserAgentParser` · `WebTDKCheck` · `WhoisQuery`

**🎮 游戏 *(9)*** — `Game2048` · `Tetris` · `Minesweeper` · `NesEmulator` · `GameBoy` · `FreeCell` · `SpiderSolitaire` · `SegaEmulator` · `Snake`

**🧩 其它 *(23)*** — `AsciiTextArt` · `BOMCheck` · `BitrateCalc` · `CIDRCalc` · `Color` · `DofCalc` · `FileDiff` · `GridPaper` · `KeyboardKeyInfo` · `LineCount` · `LlmVram` · `MediaInfo` · `Metronome` · `Pomodoro` · `QrDecode` · `RegexTester` · `ScreenRecorder` · `SensitiveWord` · `SubtitleShift` · `Teleprompter` · `WebSocketDebug` · `ZipCompress` · `ZipExtract`

> 内置页面 `AppStore`(应用中心) / `Favorites`(我的收藏) / `Help` / `Setting` 也位于 `src/App/` 下 (注册 `Type = 'misc'`), 但属固定页面而非工具。

## 🚀 开发与运行

前置依赖：Node.js 18+、Rust、[just](https://github.com/casey/just)（下面命令都依赖它）。

**先安装 just：**

| 平台 | 安装命令 |
| --- | --- |
| Windows | `winget install --id Casey.Just`（或 `scoop install just`、`choco install just`） |
| macOS | `brew install just` |
| Linux | 从 [just releases](https://github.com/casey/just/releases) 下载，或 `cargo install just` |

然后克隆仓库并初始化开发环境。`just dev-init` 会逐项检查所需组件，缺失的自动安装（前端依赖 `npm ci` / `npm install`、Rust 工具链 `rustup`、后端依赖 `cargo fetch`）；已就绪的组件会跳过并显示**绿色 ✓**。命令幂等，可随时重复执行：

```bash
git clone https://github.com/freewu/magic-tools.git
cd magic-tools
just dev-init
```

启动开发：

```bash
just dev
```

| 任务 | 命令 |
| --- | --- |
| 初始化 / 检查开发环境（幂等，就绪项显示 ✓） | `just dev-init` |
| Tauri 窗口开发模式 | `just dev` |
| 仅浏览器调试 | `just dev-renderer` → http://localhost:1212 |
| 预览生产构建产物 | `just preview` → http://localhost:4173 |
| 单元测试 | `just test` |
| 代码检查 | `just lint` |
| 打包桌面应用 | `just build` |
| 打包单体免安装 exe 并复制到 `release/` | `just release` |
| 打包指定格式 | `just bundle nsis` / `appimage` / `dmg` |
| 检查 Tauri 环境 | `just doctor` |

> ℹ️ Vite 产物为 ES Module 分包，浏览器禁止 `file://` 加载 module——**不要直接双击 `dist/index.html`**，请用 `just preview`（页面也会给出引导提示）。

## 🌐 官网

三语官网位于 [`docs/`](docs/) 目录：

- English：[`docs/index.html`](docs/index.html)
- 简体中文：[`docs/zh-CN.html`](docs/zh-CN.html)
- 繁體中文：[`docs/zh-TW.html`](docs/zh-TW.html)

## 📝 维护者指南

### 版本修改（发布前需修改）

每次发布新版本时，将下列位置统一改为相同版本号：

1. `package.json` —— `"version"`（应用内版本号经 `src/version.ts` 自动读取，无需单独改）
2. `src-tauri/Cargo.toml` —— 包 `version`（托盘菜单「MagicTools Vx.y.z」显示）
3. `src-tauri/tauri.conf.json` —— `"version"`（打包版本号）
4. `justfile` —— `version := env_var_or_default("VERSION", "...")` 默认值
5. `src/App/Help/data.tsx` —— `eventList` 顶部新增 `Vx.y.z Release` 条目（帮助页更新日志）
6. `update.md` —— 顶部新增 `# MagicTools vX.Y.Z` 发布说明节（Actions 以此作为 Release 说明）

改完建议验证：`just test && just build:renderer && cargo check`。

### 发布流程（打 tag 自动构建）

```bash
just tag 1.3.1
# 等价于: git add -A && git commit -m "chore: release v1.3.1"
#          && git tag v1.3.1 && git push && git push origin v1.3.1
```

推送 `v*` tag 会触发 GitHub Actions（`.github/workflows/build-release.yml`）三平台构建并发布到 GitHub Releases，说明取自 `update.md` **顶部第一个版本节**；同源触发 `deploy-pages.yml` 自动重新部署 Web 版到 GitHub Pages。

## ❓ 常见问题

- **关闭窗口却退不出应用？** 点击关闭按钮会隐藏到系统托盘（与旧 Electron 版一致），在托盘右键菜单选择「退出」才真正退出。
- **外部链接如何打开？** 桌面版经 Tauri opener 插件调用系统默认浏览器；纯浏览器调试环境自动回退新标签页打开。
- **自动更新？** Tauri 版暂未内置更新器——新版本请到 Releases 页面手动下载。

## 📄 许可

[MIT](LICENSE) © 2023 Bluefrog
