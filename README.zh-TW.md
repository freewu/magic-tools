<div align="center">

# 🧰 Magic Tools

**全能開發工具箱 —— 12 大分類、232 個實用工具，桌面 + Web 雙端。**

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md)

![version](https://img.shields.io/badge/magic--tools-v2.34.0-007EC6?style=flat-square&labelColor=24292F) ![ci](https://img.shields.io/github/actions/workflow/status/freewu/magic-tools/ci.yml?style=flat-square&label=CI&labelColor=24292F&logo=githubactions&logoColor=fff) ![Tauri](https://img.shields.io/badge/Tauri-2-0E7490?style=flat-square&labelColor=24292F&logo=tauri&logoColor=fff) ![React](https://img.shields.io/badge/React-18-087EA4?style=flat-square&labelColor=24292F&logo=react&logoColor=fff) ![Ant Design](https://img.shields.io/badge/Ant_Design-5-0170FE?style=flat-square&labelColor=24292F&logo=antdesign&logoColor=fff) ![MIT License](https://img.shields.io/badge/license-MIT-4F46E5?style=flat-square&labelColor=24292F)

[下載桌面版](#-下載) · [線上體驗](https://freewu.github.io/magic-tools/) · [提交 Issue](https://github.com/freewu/magic-tools/issues/new)

</div>

---

## ✨ 亮點

- **100+ 常用開發工具**，依 12 大分類組織：編解碼、類型轉換、加解密、值計算、格式化、圖片、產生器、遊戲、網路工具、運維工具、站長工具與實用工具。
- **完整的密碼學套件** —— 對稱加密（AES / DES / 3DES / SM4 / ChaCha20 / Blowfish / Rabbit / RC2–RC6 / TEA / XTEA / XXTEA / 祖沖之 ZUC）、非對稱（RSA / SM2 國密）、古典密碼（凱撒 / 柵欄 / 維吉尼亞 / 希爾），以及 Cisco Type 7。
- **雜湊與 MAC** —— MD5、SHA-1/2、SHA-3、Keccak、SM3、BCrypt、Scrypt、PBKDF2、HKDF、HMAC、CMAC、KMAC，以及 BCC / LRC / CRC 檢查碼。
- **批次 QR Code / 條碼** —— 一次產生多筆並預覽，桌面版可一鍵選取資料夾匯出全部 PNG。
- **本地運算、資料不上傳** —— 所有計算都在裝置本地完成，支援深色模式；左右兩欄寬度可拖曳調整。
- **隨處可用** —— Windows / macOS / Linux 原生桌面應用，另有純前端 Web 版免安裝即用。

## 🧰 功能總覽

> 頂部可切換 **English** 與 **简体中文** 版本。

### 🔐 加解密 *(23)*
AES 加解密 · RSA 加解密 · SM2 加解密 · SM4 加解密 · SM9 加解密 · 凱撒加解密 · 柵欄加解密 · 維吉尼亞加解密 · 希爾加解密 · Cisco Type 7 加解密 · DES 加解密 · Blowfish 加解密 · Rabbit 加解密 · RC2 加解密 · RC4 加解密 · RC5 加解密 · RC6 加解密 · ChaCha20 加解密 · 3DES 加解密 · TEA 加解密 · XTEA 加解密 · XXTEA 加解密 · 祖沖之序列密碼

### 🧮 值計算 *(15)*
Hash 值計算 · HmacHash 值計算 · SHA3 Hash 值計算 · Keccak Hash 值計算 · BCrypt · Scrypt · PBKDF2 值計算 · CMAC 計算 · HKDF 計算 · KMAC 計算 · PPI 計算 · 原碼/反碼/補碼計算 · BCC 校驗 · LRC 校驗 · CRC 校驗

### 🔄 編解碼 *(13)*
Base64 編解碼 · URL 編解碼 · Unicode 編解碼 · Punycode 編解碼 · UUencode 編解碼 · XXencode 編解碼 · BCD 編解碼 · 摩斯密碼編解碼 · JWT 編解碼器 · HTTP Basic Auth 編解碼 · BaseX 編解碼 · Base58 編解碼 · Gzip 編解碼

### ⚖️ 類型轉換 *(21)*
時間戳轉換 · 顏色格式轉換 · 進制轉換 · 樹形和路徑轉換 · GPS 座標轉換 · 經緯度格式轉換 · IP 轉換(IPv4/IPv6 ↔ 十進位/十六進位/二進位) · 下載連結轉換 · JSONL 轉換 · 人民幣大寫 · 位元組轉換 · 中文拼音 · 溫度轉換 · 距離轉換 · 配置轉換 · 字幕格式轉換 · 速度轉換 · 容量轉換 · 面積轉換 · 重量轉換 · 羅馬數字(阿拉伯數字 ↔ 羅馬數字, 1 - 3999)

### 🛠️ 格式化 *(12)*
Markdown 編輯器 · 即時渲染 Markdown 編輯器(Vditor: 即時渲染/分割/所見即所得三種模式, KaTeX 公式, 匯出 .md 與自帶樣式的 .html) · Mermaid 編輯器(即時預覽, 內建 30+ 圖形類型範例, 匯出 SVG/PNG/WebP) · 心智圖(Markdown 大綱轉 markmap 互動式心智圖, 折疊層級/縮放平移, 配色與字號, 匯出 SVG/PNG/WebP) · JSON 格式化 · JSON5 格式化 · JavaScript 格式化(美化/壓縮/混淆加密/解密還原) · SQL 格式化 · XML 格式化 · HTML 格式化 · SVG 格式化 · 中英文自動排版

### 🖼️ 圖片 *(19)*
Base64 圖片 · ASCII 圖片 · 程式碼截圖 · ICO 生成 · App Icon 生成 · 圖片主題色(合併相近色 + 佔比) · 圖片分割(2/3/4/6/9 份) · 圖片調整(依比例/依像素縮放 + 旋轉 90°·180°·270°, PNG·JPEG·WebP) · 圖片浮水印(文字/logo, 九宮格·平鋪 + 旋轉·透明度) · 佔位圖片 · Shield Badge 生成 · 圖片負片(可調強度反相) · 圖片黑白化(灰階/二值, 支援大津法自動閾值) · 圖片銳化(USM 半徑/強度/閾值) · 圖片取色(放大鏡 + HEX/RGB/HSL, 歷史色) · 圖片轉 SVG(點陣圖描線成向量, VTracer 彩色分層/黑白二值, 13 項參數 + 7 組預設) · 像素圖(圖片轉像素風: 快捷設定「人像照片 / 遊戲素材 / 抽象創作」, 像素塊平均 + 灰階 + 調色板量化 + 4×4 Bayer 抖動; 自適應 16~256 色與經典主機色板 NES·PICO-8·Game Boy·C64·CGA·ZX·SMS·MD·SFC) · GIF 拆解(載入 .gif 後逐格檢視: 動畫預覽支援播放/暫停與倍速, 影格清單可全選/反選, 匯出選中格為逐格 PNG (桌面版依「GIF 檔名/影格序號」寫入資料夾), 也可拼成精靈圖 (行列數與間隔可調)) · GIF 生成(把多張圖片依加入順序合成動畫影格, 可上移/下移/反轉調整順序; 畫布寬高尺寸模式, 影格延時可一鍵套用到全部影格, 循環次數 (0 為無限循環), 最大顏色數, 抖動, 背景透明; 用 modern-gif 在本機編碼, 產生後先預覽確認再儲存, 圖片不會上傳)

### 🎲 產生器 *(16)*
二維碼生成(批次, logo/標籤) · 條碼生成(CODE128/EAN/UPC/CODE39/ITF/MSI/Pharmacode) · 密碼生成(強度分析) · OTP 密碼產生器(TOTP/HOTP, 二維碼匯出) · 資料產生(JSON/CSV/SQL) · 點陣字產生器 · 數獨產生器(4/6/9 宮格, 唯一解, A4 列印) · 字帖產生器(米字格/田字格/回宮格/作文格, A4 列印) · Cron 規則產生(解析 + 下次執行時間) · .gitignore 產生(60+ 現成範本: 語言/框架與工具/編輯器/作業系統, 技術棧一鍵組合, 自訂追加, 跨範本自動去重) · 白板(Excalidraw 無限畫布: 圖形/箭頭/文字/手繪, 本機自動儲存, 匯出 PNG/SVG/畫布檔案 —— 不連網、無協作) · 聊天產生器(9 種平台風格: 微信/QQ/Slack/Telegram/Discord/WhatsApp/LINE/釘釘/飛書, 手機或桌面視窗預覽, 文字/圖片/語音/時間分隔四類訊息, 微信另支援紅包/轉帳卡片, 可設定聊天標題、暱稱、頭像、勿擾與手機狀態列, 匯出 PNG) · 拼豆圖紙 (上傳圖片產生拼豆圖紙: 6 種品牌色卡 (MARD / COCO / Artkal / Artkal Mini / Perler / Hama)、圖紙豆數、用色數限制、CIEDE2000 感知匹配、抖動、自動去背景、亮度/對比度/飽和度、畫筆/橡皮/換色/魔棒與復原重做、熨燙用的鏡像預覽、總豆數/成品尺寸/拼豆板統計, 匯出可列印 PNG 與色號/用量 CSV) · 假裝開會 (三套會議軟體介面 —— 騰訊會議 / Zoom / Microsoft Teams：假參與者頭像與名牌、隨機高亮的發言者、走動的計時器、會逐條到來的聊天訊息、參與者清單、假分享螢幕投影片、沉浸全螢幕 (Esc 離開)、自己的畫面可用攝影機或上傳照片代替、可合成背景人聲營造「辦公室很忙」氛圍) · 獎狀產生器(12 套內建向量底圖範本: 橫向 / 直向各 6 套, 證書標題 / 得獎者 / 榮譽名稱 / 事蹟描述 / 頒發單位 / 日期可自訂, 點擊預覽文字可直接編輯並與表單雙向同步, 可上傳自訂底圖、印章圖片或自動產生紅色圓形文字印章, 匯出高畫質 PNG 或 A4 列印) · 舒爾特方格 (3×3–7×7 數字 / 字母隨機方格, 線上計時訓練、錯誤計數與按組合儲存的最佳成績, 隱藏已點擊 / 中央注視點輔助, 支援列印每頁 1 / 2 / 4 張獨立隨機 A4 練習紙)

### 🎮 遊戲 *(10)*
2048(4×4 / 5×5 / 6×6 棋盤上合併數字, 方向鍵 / WASD / 滑動操作, 可復原最近 20 步, 最高分依棋盤分別記錄, 達到目標後還能繼續挑戰, 桌面版與 Web 版都能玩) · 俄羅斯方塊(10×20 經典下落方塊: 方向鍵 / WASD 移動, X·Z 雙向旋轉, 空白鍵硬降, C 暫存, 7-bag 隨機器 + 3 個方塊預覽, 幽靈方塊落點提示, 貼牆自動微調; 軟降 / 硬降計分, 一次消 1~4 行依等級翻倍計分 (每消 10 行升級, 等級越高下落越快), 記錄最高分, 支援全螢幕) · 掃雷(經典排雷: 初級 9×9/10 雷、中級 16×16/40 雷、高級 30×16/99 雷, 也可自訂寬高與雷數, 首點及 3×3 鄰域必定無雷, 右鍵 旗 → 問號 → 空 循環標記, 雙擊 / 中鍵一鍵連開, 觸屏長按插旗, 每種棋盤分別記錄最快通關用時, 三檔格子大小, 計時與全螢幕) · NES 模擬器(用 jsnes 核心在本機跑 .nes 遊戲: 拖入或選擇檔案即可開始, 顯示卡帶 Mapper / PRG / CHR / 制式 / 鏡像 / 電池存檔, 虛擬十字鍵, 支援 USB / 藍牙手把, 鍵位可逐個重綁, F5 / F8 快速存讀檔 + .nesstate 存檔匯入匯出, PNG 截圖, 0.5×~2× 倍速與音量調節, 暫停 / 重置 / 全螢幕, 全螢幕時畫面底部浮出虛擬按鍵 (可關 / 可調透明度, 按下有動效)) · Sega 模擬器(用 Genesis Plus GX 的 WebAssembly 核心 + EmulatorJS 4.2.3 在本機跑 Mega Drive / Genesis、Master System、Game Gear 遊戲: 選擇或拖入 .md / .bin / .gen / .smd / .sms / .gg 檔案 (也支援 .zip / .7z 壓縮檔自動解壓), 依副檔名自動判定機型, 顯示機型 / 檔案大小 / 核心版本, 預設音量與自動全螢幕可設, 支援即時存檔與依 ROM 名記住電池存檔, 鍵盤鍵位可逐個重綁 (點一下按鍵再按新鍵, 存本機, 執行中即時生效), 畫面上的半透明虛擬按鍵 (透明度可調, 按鍵按下有動效), 手把支援, 全螢幕, 完全離線執行) · 貪吃蛇(經典 20×20 貪吃蛇: 四段速度與四段尺寸, 記分與設定都在棋盤上方, 可開穿牆與 12 格固定障礙, 限時 9 秒的金蘋果 30 分, 方向鍵 / WASD 轉向 (帶轉向佇列), 手機滑動棋盤或點螢幕方向盤, 音效用 Web Audio 現場合成, 最高分存本機, 支援全螢幕, 桌面版與 Web 版都能玩) · 數獨(4×4 / 6×6 / 9×9 數獨: 四檔難度, 題目本機隨機產生且保證唯一解, 支援候選標記、提示、復原與重複數字標紅, 依規格與難度記錄最佳用時, 計時與自動存檔, 鍵盤 + 滑鼠 / 觸控操作, 全螢幕)

### 🌐 網路工具 *(30)*
IP 子網路計算器(網路 / 廣播 / 遮罩 / 可用範圍與二進位) · 子網路劃分工具(依前綴或子網路數拆分) · 子網路速查表(prefix / mask / wildcard / 主機數) · 萬用字元遮罩計算器 · ACL 規則助手(萬用字元比對與 ACL 產生) · MAC 位址處理(格式轉換與廠商前綴) · VLAN ID 校驗(1-4094 與保留 ID) · VLAN 規劃工具(依部門分配 ID / 名稱 / 網段) · 路由彙總計算器(多網段合併為最短前綴) · 遮罩批次轉換(prefix / mask / wildcard / hex 批次互轉) · AS 號校驗(公網 / 私網 / 保留) · 遮罩二進位視覺化(逐位展示網路位與主機位) · IP 位址排序(混合 IPv4 / CIDR 排序去重) · VLSM 規劃計算器(依主機數分配變長子網路) · IPv6 子網路計算器(壓縮 / 展開與子網路劃分) · IP 協定號查詢(ICMP / TCP / UDP 等) · CIDR 位址空間視覺化(依區塊展示佔比) · 路由優先級對比(華為 / 思科等路由協定優先級) · 子網位元視覺化 · VLAN 隔離視覺化(同 VLAN / 跨 VLAN 通訊) · 封包標頭視覺化(乙太網路 / IP / TCP / UDP) · 遮罩數軸視覺化 · 路由路徑繪圖器(逐跳路徑與遮罩) · MTU 分片視覺化(分片偏移 / DF) · 連接埠速率雙工看板(速率 / 雙工 / 自協商相容) · 公網/私網 IP 判斷 · IPAM 位址規劃器(已用 / 空閒 / 衝突與下一可用子網路) · DHCP 位址池規劃器(閘道 / 位址池 / 排除範圍 / 可用數) · DNS 記錄校驗器(A / AAAA / CNAME / MX / TXT 等) · 網段重疊批次檢測器(多 CIDR 衝突檢測)

### 🛠️ 運維工具 *(37)*
Chmod 權限 · iptables 規則(日常情境一鍵產生: 開放連接埠 / 封鎖 IP / 封鎖網段 / 連接埠轉發; 也可解析現有規則或依表單產生指令, 支援 iptables-save) · tc 規則(HTB / TBF / netem 限速與弱網模擬, 入口限速走 ifb) · 頻寬延遲積計算(頻寬 × RTT 算鏈路上在途資料量, 給出在途封包數與建議 TCP 視窗 2 × BDP, 超 65535 位元組時給 RFC 7323 視窗縮放係數與 tcp_rmem 建議值) · NVR 儲存計算(依位元率 × 每天小時數 × 保存天數 × 路數 + 冗餘百分比估算錄影容量, 給出總容量與所需硬碟數量 / 餘量, 內建 720P~4K 的 H.264 / H.265 位元率參考表, 點位元率即套用) · RAID 容量計算(RAID0/1/5/6/10/50/60 與 JBOD: 可容量 / 裸容量 / 使用率 / 校驗碟 / 容錯能力, 折算系統內 TiB, 含最少碟數、偶數碟與完整分組校驗, 同級對比表與級別對照表) · nginx 設定(靜態站點 / SPA / PHP / 反向代理, 含 TLS、gzip、靜態快取、限流、防盜連, 直接產生 vhost 設定檔) · htpasswd 生成 · 設定產生器(華為 / 華三 / 思科 等裝置介面、VLAN、路由、ACL 與 NAT 範本一鍵產生) · 磁碟水位預估(依目前使用量與日均成長推算觸線 / 寫滿時間並反推擴容容量) · SSH 金鑰產生器(Ed25519 / RSA 2048-4096 / ECDSA P-256·P-384, 本機產生 OpenSSH 私鑰、公鑰與指紋) · Systemd Unit 產生器(service / timer / socket 範本與安裝指令) · Umask 權限計算(八進位 / 符號權限與檔案、目錄結果及預設) · LVM 規劃計算器(依磁碟與 PE 規劃 VG / LV 並產生 pvcreate / vgcreate / lvcreate 指令) · Sysctl 參數產生(情境預設、sysctl.d 設定與 sysctl -w 指令) · Fstab 產生與校驗(範本、語法與掛載點檢查、備份及 mount -a 指令) · sshd_config 產生器(安全加固預設、設定片段與 sshd -t 校驗指令) · 檔案系統配額估算(ext4 / xfs 容量與 inode 雙線估算、setquota / xfs_quota 指令) · lsblk 解析器(解析樹狀輸出, 標出未格式化 / 未掛載裝置並給出逐裝置排查指令) · dmesg 關鍵字過濾(OOM / IO / 鏈路 / 呼叫堆疊等分組、層級篩選、去重與 grep 指令產生) · 備份視窗與 RPO/RTO 計算(壓縮去重後的有效資料量、全量 / 增量 / 差異備份耗時、實際 RPO / RTO、復原鏈、視窗佔用、最低頻寬與保留容量，附 3-2-1 自查) · 磁碟 IOPS 計算(HDD / SAS / SATA SSD / NVMe 基線，RAID 讀寫並行度與寫懲罰，混合隨機 IOPS、順序頻寬與重建時間) · fail2ban 設定產生(sshd / Nginx Jail 預設、封鎖策略與累進封鎖、ignoreip 白名單、風險檢查與校驗 / 部署 / 解封指令) · 防火牆規則產生(iptables 與 nftables 腳本，預設策略、SSH 限速、連接埠 / 範圍 / 來源 / 協定規則、ICMP 與丟棄日誌、風險檢查及持久化指令) · K8s 節點與 Pod 資源規劃(節點規格、預留、DaemonSet、Pod Requests / Limits / 副本數、單節點可排程 Pod、最少與建議節點數、使用率與風險建議、Deployment YAML) · 日誌容量與保留估算(每日日誌量、節點、壓縮、副本、開銷、分片與保留天數；叢集容量、節點數、Elasticsearch ILM / logrotate / Loki 設定與風險檢查) · sudoers 設定產生(使用者或群組、生效主機、Runas、指令白名單或 ALL、NOPASSWD / NOEXEC / SETENV / LOG_INPUT 選項、風險檢查、visudo 校驗與部署指令) · ss / netstat 輸出解析(解析 ss 與 netstat 輸出，統計監聽連接埠、連線狀態分布、遠端連線與程序佔用，標出監聽在萬用位址的高危連接埠，支援依狀態 / 連接埠 / IP / 程序篩選並匯出 TSV) · 網卡 Bond / Bridge / VLAN 設定產生(產生 Linux bond 模式、bridge 連接埠與 VLAN 子介面設定，含衝突檢查與 nmcli / netplan / ifcfg / systemd-networkd 四種格式輸出) · netplan 靜態 IP 設定產生(多網卡 Netplan YAML，支援 IPv4 / IPv6 多位址、預設閘道、DNS 與靜態路由及檢查) · Prometheus 儲存容量估算(依活躍序列數、採集間隔、每樣本位元組、保留天數與磁碟餘量估算 TSDB 磁碟需求與寫入速率，產生啟動參數、記錄 / 告警規則與分析指令) · auditd 稽核規則產生(檔案 watch、syscall 與特權規則、全域控制項、風險檢查與 augenrules / ausearch / aureport 指令) · Docker daemon.json 產生(資料目錄、日誌驅動與輪替、橋接位址池、映像加速、資源限制與安全選項，附 JSON 檢查) · Swap / ulimit 規劃(依記憶體與情境規劃 Swap 與 swappiness，依並發連線推算 nofile / nproc，輸出 sysctl / limits.conf / systemd 限制並做風險檢查) · 伺服器並發與頻寬估算(依日均 PV、單請求大小與峰值係數估算峰值 QPS、並發、頻寬與伺服器台數，附 Nginx / Tomcat 調校與壓測指令) · 連接埠規劃表產生(整理服務、協定、連接埠範圍、節點與暴露範圍，檢查連接埠衝突與公網高危暴露，匯出 Markdown / CSV) · TLS 安全設定產生(Nginx / Apache 現代 TLS 1.2 / 1.3 設定檔、加密套件、HSTS、OCSP Stapling、HTTP/2、mTLS 與驗證指令)

### 🌐 站長工具 *(13)*
HTML 標籤去除 · 瀏覽器指紋 · CSR 申請文件(本機產生 RSA 私鑰 + PKCS#10 請求, 支援 SAN) · URL 提取 · Cookie 分析 · UA 解析器 · Sitemap 檢查 · 關鍵詞密度 · 網頁TDK 資訊檢測 · DNS 查詢(僅桌面版) · Whois 查詢(僅桌面版) · MTR 查詢(僅桌面版: traceroute + ping, 逐跳丟包/RTT/抖動) · robots.txt 生成

### 🧩 其他 *(23)*
CSS 配色 · 行數統計 · 正則表達式 · 檔案比較 · 格子紙(可列印方格 / 點陣 / 橫線紙, A3·A4·B5·B6) · 鍵盤按鍵資訊 · ASCII 文字 · CIDR 計算器 · WebSocket 偵錯 · 提詞器(調速/淡入淡出/逐行高亮/閱讀基準線可開關、自訂顏色並上下調整位置/全螢幕, 開始前可先倒計時, 空格 開始·暫停·取消倒計時, 預設值可在設定裡改/頁面一鍵儲存) · BOM 檢查(偵測 / 移除 / 新增 UTF-8·UTF-16·UTF-32 BOM, 編碼推測與文字預覽) · 節拍器(20~300 BPM, 拍號與拍內細分, 3 種音色 + 音量, 開始前預排拍倒計時, 全螢幕閃爍圓點, 連擊測速) · 螢幕錄製(瀏覽器專享: 擷取螢幕/視窗/分頁, 可選系統聲音與麥克風, 影格率·位元率·解析度可選, 一鍵儲存 WebM/MP4) · 二維碼解析(上傳/拖曳/貼上二維碼圖片, 用 jsQR 讀出內容: 網址·WiFi 配網·名片·郵件·電話·簡訊·座標·動態密碼, 結構化欄位顯示, 預覽圖上框出二維碼位置, 反色策略可調, 本機歷史記錄) · 敏感詞檢測(Aho–Corasick 掃描, 通用/小紅書/微信公眾號三套詞庫: 危險等級、命中位置與替換建議, 一鍵打碼與報告匯出, 寬鬆匹配可揪出「微 信」這類繞過寫法) · 番茄鐘(專注/短休/長休循環, 5 種內建合成提示音或指定自己的音訊檔, 提示音可設重複次數, 彈窗通知桌面端用系統彈窗, 時鐘背景與專注/休息數字配色可調, 背景可換成自己的圖片, 全螢幕支援空格/Enter 開始·暫停) · Zip 壓縮(拖曳檔案或資料夾並保留目錄層級, 壓縮等級 0~9, 自訂壓縮檔名, 重名自動加序號, 顯示壓縮前後體積) · Zip 解壓(項目清單依大小/時間顯示, 全選/反選, 文字與圖片線上預覽, 依壓縮檔內層級解壓到指定目錄, 單一項目也可直接下載, 中文檔名編碼 auto/UTF-8/GBK/Big5) · 碼率體積計算(依影片/音訊碼率、時長與封裝開銷估算檔案體積, 或依目標體積反推可用影片碼率; 內建 5 個常用檔位與參考表, 體積自動在 GB/TB 間切換並給出 GiB 折合值, 附公式與常見問題) · 媒體軌道資訊(讀取影片檔案的容器索引, 列出各條軌道: 類型、編碼、解析度、影格率、碼率與語言; 支援 MP4/MOV/MKV/WebM, 辨識 BT.2020·PQ·HLG 並標註 HDR, 可複製文字資訊, 只在本機讀取不上傳) · 字幕時間軸偏移(給整條字幕時間軸加減同一個偏移量, 支援 SRT / VTT / ASS / SSA, ±0.5 / ±1 / ±5 秒快捷按鈕, 起點負數截到 0 並回報刪除條數, 保持原格式與 BOM, 可預覽與下載, 全程瀏覽器本機處理) · 大模型顯存(推理與訓練顯存估算, 內建 10 個模型預設, 權重與 KV Cache 精度、上下文長度、並發、TP 多卡切分, 單卡檔位適配與 80 GB 卡最大並發, 附公式與經驗提示, 本機記住上次輸入) · 景深計算器(7 種畫幅與對應彌散圓、33 個焦距、11 檔光圈、對焦距離支援快捷檔位, 輸出超焦距 / 近景深點 / 遠景深點 / 總景深範圍, 畫幅表可點擊切換, 附公式與說明)

> 另有內建頁面：**應用中心**(支援按應用名稱 / 分類名稱搜尋 + 分類篩選)、**我的收藏**(常用工具集中收藏, 懸浮入口可拖到任意位置)、**說明與更新日誌**、**設定**。

## 💻 下載

| 平台 | 安裝檔 | 說明 |
| --- | --- | --- |
| Windows | `MagicTools_x64.exe` | 單一免安裝 exe（需 WebView2，Win10/11 系統內建） |
| Windows | `MagicTools_x64-setup.exe` | NSIS 安裝包，內建完整 WebView2 執行時（沒有 WebView2 的機器也能安裝） |
| macOS | `MagicTools_macOS-universal.zip` | 通用包（Apple Silicon + Intel） |
| Linux | `MagicTools_amd64.AppImage` | AppImage |

👉 **[前往 Releases 下載最新版](https://github.com/freewu/magic-tools/releases/latest)**

**Web 版**：免安裝，直接前往 [freewu.github.io/magic-tools/tools](https://freewu.github.io/magic-tools/tools/)。支援在 URL 加上 `?lang=` 參數指定語言供外部深層連結跳轉（如簡體文件跳轉 `?lang=zh-CN`、English 文件跳轉 `?lang=en`，也支援 `cn` / `tw` / `en` 簡寫）。

## 🛠 技術棧

| 層 | 選型 |
| --- | --- |
| 桌面框架 | [Tauri 2](https://tauri.app/)（Rust） |
| 前端 UI | [React 18](https://react.dev/) |
| 元件庫 | [Ant Design 5](https://ant.design/) |
| 建置 | Vite 8（Rolldown） |
| 任務執行 | [just](https://github.com/casey/just) |

其他元件：CryptoJS、js-base64、color-convert、SQL Formatter、highlight.js、base-x、pinyin-pro、js-ini、yaml、toml-patch、deepmerge。

## 📦 專案結構

```
magic-tools
├── src-tauri/            # Tauri 2 主程序 (Rust): 視窗/系統匣/外部連結/設定
├── src/                  # React 前端
│   ├── App/              # 工具集合 + 應用殼: 新增目錄後需登記到 index.tsx 的 list (見下)
│   │   ├── index.tsx         # 工具註冊表 (list) + 應用殼: 側邊欄選單生成 (genMenuList) + 內容區
│   │   ├── app-modules.ts    # 建置期用 import.meta.glob 靜態收集 (取代 webpack context 動態匯入)
│   │   ├── app-i18n.ts       # 應用註冊表: appNameOf() 等取各工具/固定頁三語名稱
│   │   ├── lang-packs.ts     # 彙總各工具 lang.ts 的預設語言包 (default 匯出)
│   │   └── <工具>/           # 每工具一個目錄 (目前 232 個, 清單見下) — 兩步註冊
│   │       ├── define.tsx    # 註冊中繼資料: AppName(zh-CN 預設名) / Icon / Type(分組)
│   │       ├── index.tsx     # 工具頁面元件 (預設匯出, 懶載入)
│   │       ├── lang.ts       # 預設語言包 + 三語詞條 (zh 短語即 key, 值=[zh-TW, en]) + 本地取詞函式
│   │       ├── lib.ts        # 純函式邏輯, 頁面與單測共用 (絕大多數工具)
│   │       ├── lib.test.ts   # jest 單測 (182 個工具; 開發時用 `npm test -- src/App/<工具>` 只跑該工具)
│   │       ├── data.ts       # 選項/常數表與型別 (91 個工具)
│   │       ├── setting.tsx   # 設定中心內本工具的設定面板 (88 個工具)
│   │       └── intro.tsx     # About/說明 三語內容 (70 個工具)
│   ├── layout/           # 主框架: 側邊欄/內容區
│   ├── hook/             # 全域狀態: 主題/應用上下文
│   └── lib/              # 共用工具庫
├── docs/                 # 官網 (EN / zh-CN / zh-TW) + 截圖
├── dist/                 # Web 建置產物 (部署到 GitHub Pages)
└── justfile              # 建置/打包/發布腳本
```

### `src/App/` 現有工具清單

[`src/App/`](src/App/) 下現有 **232** 個工具目錄, 每個目錄 = 一個工具, 由其中 `define.tsx` 宣告。**新增工具需兩步登記**：(1) 把目錄名追加到 [`src/App/index.tsx`](src/App/index.tsx) 的 `list` 陣列 (該陣列決定側邊欄/應用中心選單順序與路由; `import.meta.glob` 只負責發現頁面元件, 不決定選單); (2) 把其 `lang.ts` 預設匯出加入 [`src/App/lang-packs.ts`](src/App/lang-packs.ts), 名稱與介面文案才能隨語言切換。按下表 `Type` 分組列出 (與側邊欄/上方功能總覽一致), 括號內為目錄數。除下列公共檔案外, 個別工具另有私有檔案 (如 `AESCrypto/gcm.ts`、`Hash/sm3.ts`+`keccak.ts`、`CronRules/parse.tsx`、`Setting/setting-*.tsx` 等):

**🔐 加解密 *(23)*** — `AESCrypto` · `BlowfishCrypto` · `CaesarCrypto` · `ChaCha20Crypto` · `CiscoType7` · `DESCrypto` · `HillCrypto` · `RC2Crypto` · `RC4Crypto` · `RC5Crypto` · `RC6Crypto` · `RSACrypto` · `RabbitCrypto` · `RailFenceCrypto` · `SM2Crypto` · `SM4Crypto` · `SM9Crypto` · `TEACrypto` · `TripleDESCrypto` · `VigenereCrypto` · `XTEACrypto` · `XXTEACrypto` · `ZucCrypto`

**🧮 值計算 *(15)*** — `BCCCheck` · `BcryptCalc` · `CMACCalc` · `CRCCheck` · `ComplementCalc` · `HKDFCalc` · `Hash` · `HmacHash` · `KMACCalc` · `KeccakHash` · `LRCCheck` · `PBKDF2Calc` · `PPICalc` · `SHA3Hash` · `ScryptCalc`

**🔄 編解碼 *(13)*** — `BCDCodec` · `Base58Codec` · `Base64` · `BaseXCodec` · `BasicAuthCodec` · `GzipCodec` · `JWTDecoder` · `MorseCodec` · `Punycode` · `URL` · `UUencode` · `Unicode` · `XXencode`

**⚖️ 類型轉換 *(21)*** — `AreaConvert` · `ByteConvert` · `ColorConvert` · `ConfigConvert` · `DistanceConvert` · `DownloadLinkConvert` · `GPSConvert` · `LatLngConvert` · `IPConvert` · `JSONLConvert` · `NumberConvert` · `PinyinConvert` · `RMBConvert` · `RomanNumeral` · `SpeedConvert` · `SubtitleConvert` · `TemperatureConvert` · `Time` · `TreePathConvert` · `VolumeConvert` · `WeightConvert`

**🛠️ 格式化 *(12)*** — `CnEnSpacing` · `HtmlFormat` · `JSON5Formatter` · `JsFormatter` · `JsonFormatter` · `MarkdownEditor` · `MermaidEditor` · `MindMap` · `SQLFormatter` · `SvgFormat` · `VditorMarkdown` · `XmlFormatter`

**🖼️ 圖片 *(19)*** — `AppIconGenerator` · `AsciiImageGenerator` · `Base64Image` · `CodeShot` · `GifGenerator` · `GifSplit` · `IcoGenerator` · `ImageColor` · `ImageColorPicker` · `ImageGrayscale` · `ImageNegative` · `ImageResize` · `ImageSharpen` · `ImageSplit` · `ImageToSvg` · `ImageWatermark` · `PixelArt` · `PlaceholderImage` · `ShieldBadgeGenerator`

**🎲 產生器 *(16)*** — `BarcodeGenerator` · `BeadPatternGenerator` · `CertificateGenerator` · `ChatGenerator` · `CopybookGenerator` · `CronRules` · `DotMatrixFont` · `FakeMeeting` · `GitignoreGenerator` · `MockData` · `OTPGenerator` · `PasswordGenerator` · `QRCodeGenerator` · `SchulteGrid` · `SudokuGenerator` · `Whiteboard`

**🌐 網路工具 *(30)*** — `IpSubnetCalc` · `SubnetTool` · `SubnetCheatSheet` · `WildcardMask` · `AclTool` · `MacTool` · `VlanCheck` · `VlanPlanner` · `RouteSum` · `MaskBatch` · `AsCheck` · `MaskBinary` · `IpSort` · `VlsmCalc` · `Ipv6Subnet` · `IpProtocol` · `CidrVisualizer` · `RoutePriority` · `SubnetBits` · `VlanVisualizer` · `PacketHeader` · `MaskNumberline` · `RouteDraw` · `MtuFragment` · `PortDuplex` · `IpCheck` · `Ipam` · `DhcpPool` · `DnsRecordCheck` · `CidrOverlap`

**🛠️ 運維工具 *(37)** — `AuditdRulesGenerator` · `BackupWindowCalc` · `BDPCalc` · `BondBridgeVlanGenerator` · `Chmod` · `ConfigGenerator` · `DiskIopsCalc` · `DiskWatermark` · `DmesgFilter` · `DockerDaemonJsonGenerator` · `Fail2banGenerator` · `FirewallGenerator` · `FstabGen` · `HtpasswdGenerator` · `IptablesRules` · `K8sResourceCalc` · `LogCapacityCalc` · `LsblkParser` · `LVMCalc` · `NetplanStaticIpGenerator` · `NVRCalc` · `NginxConfig` · `PortPlanningGenerator` · `PrometheusStorageCalc` · `QuotaPlanner` · `RAIDCalc` · `ServerConcurrencyCalc` · `SsNetstatParser` · `SSHKeyGen` · `SshdGen` · `SudoersGenerator` · `SwapUlimitPlanner` · `SysctlGen` · `SystemdGen` · `TcRules` · `TlsSecurityConfigGenerator` · `UmaskCalc`

**🌐 站長工具 *(13)*** — `BrowserFingerprint` · `CSRGenerator` · `CookieAnalyzer` · `DnsQuery` · `HtmlStripText` · `KeywordDensity` · `MtrQuery` · `RobotsTxtGenerator` · `SitemapCheck` · `UrlExtract` · `UserAgentParser` · `WebTDKCheck` · `WhoisQuery`

**🎮 遊戲 *(9)*** — `Game2048` · `Tetris` · `Minesweeper` · `NesEmulator` · `GameBoy` · `FreeCell` · `SpiderSolitaire` · `SegaEmulator` · `Snake`

**🧩 其他 *(23)*** — `AsciiTextArt` · `BOMCheck` · `BitrateCalc` · `CIDRCalc` · `Color` · `DofCalc` · `FileDiff` · `GridPaper` · `KeyboardKeyInfo` · `LineCount` · `LlmVram` · `MediaInfo` · `Metronome` · `Pomodoro` · `QrDecode` · `RegexTester` · `ScreenRecorder` · `SensitiveWord` · `SubtitleShift` · `Teleprompter` · `WebSocketDebug` · `ZipCompress` · `ZipExtract`

> 內建頁面 `AppStore`(應用中心) / `Favorites`(我的收藏) / `Help` / `Setting` 也位於 `src/App/` 下 (註冊 `Type = 'misc'`), 但屬固定頁面而非工具。

## 🚀 開發與執行

前置依賴：Node.js 18+、Rust、[just](https://github.com/casey/just)（下列指令都依賴它）。

**先安裝 just：**

| 平台 | 安裝指令 |
| --- | --- |
| Windows | `winget install --id Casey.Just`（或 `scoop install just`、`choco install just`） |
| macOS | `brew install just` |
| Linux | 從 [just releases](https://github.com/casey/just/releases) 下載，或 `cargo install just` |

然後複製倉庫並初始化開發環境。`just dev-init` 會逐項檢查所需元件，缺少的自動安裝（前端依賴 `npm ci` / `npm install`、Rust 工具鏈 `rustup`、後端依賴 `cargo fetch`）；已就緒的元件會跳過並顯示**綠色 ✓**。指令冪等，可隨時重複執行：

```bash
git clone https://github.com/freewu/magic-tools.git
cd magic-tools
just dev-init
```

啟動開發：

```bash
just dev
```

| 任務 | 指令 |
| --- | --- |
| 初始化 / 檢查開發環境（冪等，就緒項目顯示 ✓） | `just dev-init` |
| Tauri 視窗開發模式 | `just dev` |
| 僅瀏覽器除錯 | `just dev-renderer` → http://localhost:1212 |
| 預覽正式建置產物 | `just preview` → http://localhost:4173 |
| 單元測試 | `just test` |
| 程式碼檢查 | `just lint` |
| 打包桌面應用 | `just build` |
| 打包單一免安裝 exe 並複製到 `release/` | `just release` |
| 打包指定格式 | `just bundle nsis` / `appimage` / `dmg` |
| 檢查 Tauri 環境 | `just doctor` |

> ℹ️ Vite 產物為 ES Module 分包，瀏覽器禁止 `file://` 載入 module——**請勿直接雙擊 `dist/index.html`**，請改用 `just preview`（頁面也會顯示引導提示）。

## 🌐 官網

三語官網位於 [`docs/`](docs/) 目錄：

- English：[`docs/index.html`](docs/index.html)
- 简体中文：[`docs/zh-CN.html`](docs/zh-CN.html)
- 繁體中文：[`docs/zh-TW.html`](docs/zh-TW.html)

## 📝 維護者指南

### 版本修改（發布前需修改）

每次發布新版本時，將下列位置統一改為相同版本號：

1. `package.json` —— `"version"`（應用內版本號由 `src/version.ts` 自動讀取，無需另外改）
2. `src-tauri/Cargo.toml` —— 套件 `version`（系統匣選單「MagicTools Vx.y.z」顯示）
3. `src-tauri/tauri.conf.json` —— `"version"`（打包版本號）
4. `justfile` —— `version := env_var_or_default("VERSION", "...")` 預設值
5. `src/App/Help/data.tsx` —— `eventList` 頂部新增 `Vx.y.z Release` 項目（說明頁更新日誌）
6. `update.md` —— 頂部新增 `# MagicTools vX.Y.Z` 發布說明章節（Actions 以此作為 Release 說明）

改完建議驗證：`just test && just build:renderer && cargo check`。

### 發布流程（打 tag 自動建置）

```bash
just tag 1.3.1
# 等同於: git add -A && git commit -m "chore: release v1.3.1"
#          && git tag v1.3.1 && git push && git push origin v1.3.1
```

推送 `v*` tag 會觸發 GitHub Actions（`.github/workflows/build-release.yml`）三平台建置並發布到 GitHub Releases，說明取自 `update.md` **頂部第一個版本章節**；同源觸發 `deploy-pages.yml` 自動重新部署 Web 版到 GitHub Pages。

## ❓ 常見問題

- **關閉視窗卻退不出應用？** 點擊關閉按鈕會隱藏到系統匣（與舊 Electron 版一致），在系統匣右鍵選單選擇「退出」才會真正退出。
- **外部連結如何開啟？** 桌面版經 Tauri opener 外掛呼叫系統預設瀏覽器；純瀏覽器除錯環境自動退回新分頁開啟。
- **自動更新？** Tauri 版暫未內建更新器——新版本請到 Releases 頁面手動下載。

## 📄 授權

[MIT](LICENSE) © 2023 Bluefrog
