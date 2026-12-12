// BDPCalc 语言包: 名称 (zh-CN = define.tsx AppName 默认; 缺省回退 zh-CN)
export default {
  default: 'zh-CN',
  'zh-TW': { appName: "頻寬延遲積 (BDP)" },
  en: { appName: "BDP Calculator" },
} as const;

// 界面文案词条 (zh 短语即 key; 缺 zh-CN 时回退原文)
const bdplangRows: Record<string, [string, string]> = {
  '带宽时延积 (BDP) 计算器': ['頻寬延遲積 (BDP) 計算器', 'Bandwidth-Delay Product (BDP) calculator'],
  'BDP (Bandwidth-Delay Product) = 带宽 × 往返时延, 表示链路上「已发出但尚未确认」的数据量。输入带宽与 RTT 即可得到 BDP 字节数、在途数据包数与建议的 TCP 窗口 (2 × BDP), 用于高带宽长延迟链路的 TCP 调优。': ['BDP (Bandwidth-Delay Product) = 頻寬 × 往返延遲, 表示鏈路上「已送出但尚未確認」的資料量。輸入頻寬與 RTT 即可得到 BDP 位元組數、在途封包數與建議的 TCP 視窗 (2 × BDP), 用於高速率長延遲鏈路的 TCP 調校。', 'BDP (Bandwidth-Delay Product) = bandwidth × round-trip time — the amount of data that is "in flight" but not yet acknowledged. Enter bandwidth and RTT to get the BDP in bytes, the number of in-flight packets and the recommended TCP window (2 × BDP) for tuning high-bandwidth, high-latency links.'],
  '带宽': ['頻寬', 'Bandwidth'],
  '单位': ['單位', 'Unit'],
  '往返时延 (RTT)': ['往返延遲 (RTT)', 'Round-trip time (RTT)'],
  '毫秒 (ms)': ['毫秒 (ms)', 'milliseconds (ms)'],
  '计算': ['計算', 'Compute'],
  '清空': ['清空', 'Clear'],
  '快速示例:': ['快速範例:', 'Quick examples:'],
  '100M 宽带 / 40ms': ['100M 寬頻 / 40ms', '100M broadband / 40ms'],
  '千兆局域网 / 1ms': ['千兆區域網路 / 1ms', 'Gigabit LAN / 1ms'],
  '跨洋链路 / 150ms': ['跨洋鏈路 / 150ms', 'Transoceanic link / 150ms'],
  '卫星链路 / 500ms': ['衛星鏈路 / 500ms', 'Satellite link / 500ms'],
  '请输入大于 0 的带宽与往返时延': ['請輸入大於 0 的頻寬與往返延遲', 'Enter a bandwidth and RTT greater than 0'],
  '计算结果': ['計算結果', 'Result'],
  '带宽 (bit/s)': ['頻寬 (bit/s)', 'Bandwidth (bit/s)'],
  'BDP (比特)': ['BDP (位元)', 'BDP (bits)'],
  'BDP (字节)': ['BDP (位元組)', 'BDP (bytes)'],
  '在途数据包数 (MSS 1460 B)': ['在途封包數 (MSS 1460 B)', 'In-flight packets (MSS 1460 B)'],
  '建议 TCP 窗口 (2 × BDP)': ['建議 TCP 視窗 (2 × BDP)', 'Recommended TCP window (2 × BDP)'],
  '窗口缩放 (Window Scale)': ['視窗縮放 (Window Scale)', 'Window scale'],
  '需要 (系数 {n})': ['需要 (係數 {n})', 'Required (factor {n})'],
  '不需要': ['不需要', 'Not required'],
  '个': ['個', ''],
  'TCP 窗口字段只有 16 位 (最大 65535 字节), BDP 超过这个值时必须启用窗口缩放 (RFC 7323), 否则单连接吞吐会被窗口上限卡住。': ['TCP 視窗欄位只有 16 位 (最大 65535 位元組), BDP 超過此值時必須啟用視窗縮放 (RFC 7323), 否則單一連線吞吐會被視窗上限卡住。', 'The TCP window field is only 16 bits (65535 bytes max), so window scaling (RFC 7323) is required once BDP exceeds that — otherwise a single connection is capped by the window limit.'],
  '建议 net.ipv4.tcp_rmem 最大值': ['建議 net.ipv4.tcp_rmem 最大值', 'Suggested net.ipv4.tcp_rmem max'],
  '计算公式': ['計算公式', 'Formula'],
  'BDP (bytes) = 带宽 (bit/s) × RTT (ms) ÷ 1000 ÷ 8': ['BDP (bytes) = 頻寬 (bit/s) × RTT (ms) ÷ 1000 ÷ 8', 'BDP (bytes) = bandwidth (bit/s) × RTT (ms) ÷ 1000 ÷ 8'],
  'BDP 是 TCP 调优的核心概念: 对高速率、高延迟链路, 接收窗口小于 BDP 时实际吞吐量会被限制在 窗口 ÷ RTT 以内, 与链路带宽无关。': ['BDP 是 TCP 調校的核心概念: 對高速率、高延遲鏈路, 接收視窗小於 BDP 時實際吞吐量會被限制在 視窗 ÷ RTT 以內, 與鏈路頻寬無關。', 'BDP is the core concept of TCP tuning: on fast, high-latency links a receive window smaller than the BDP caps throughput at window ÷ RTT, regardless of link bandwidth.'],
  '例: 1 Gbit/s × 150 ms 的跨洋链路, BDP ≈ 17.5 MiB, 单连接窗口小于该值时跑不满带宽。': ['例: 1 Gbit/s × 150 ms 的跨洋鏈路, BDP ≈ 17.5 MiB, 單一連線視窗小於該值時跑不滿頻寬。', 'e.g. a 1 Gbit/s × 150 ms transoceanic link has a BDP of ≈ 17.5 MiB — a single connection cannot fill it with a smaller window.'],
  '典型 RTT 参考值': ['典型 RTT 參考值', 'Typical RTT values'],
  '典型带宽参考值': ['典型頻寬參考值', 'Typical bandwidth values'],
  '场景': ['場景', 'Scenario'],
  '说明': ['說明', 'Notes'],
  '参考值': ['參考值', 'Reference'],
  '局域网 / 数据中心': ['區域網路 / 資料中心', 'LAN / data center'],
  '交换以太网, 本地子网': ['交換乙太網路, 本地子網', 'Switched Ethernet, local subnet'],
  '城域 / ISP': ['城域 / ISP', 'Metro / ISP'],
  '本地对等互联, 地区服务器': ['本地對等互聯, 地區伺服器', 'Local peering, regional servers'],
  '同国家跨地区': ['同國家跨地區', 'Cross-region, same country'],
  '跨地区陆地光纤': ['跨地區陸地光纖', 'Terrestrial long-haul fiber'],
  '跨大陆 / 洲际': ['跨大陸 / 洲際', 'Cross-continent / intercontinental'],
  '例如美国–欧洲、美国–亚洲': ['例如美國–歐洲、美國–亞洲', 'e.g. US–Europe, US–Asia'],
  '地球同步卫星': ['地球同步衛星', 'Geostationary satellite'],
  '约 36,000 公里单跳往返': ['約 36,000 公里單跳往返', '~36,000 km round trip per hop'],
  'VDSL / 固定无线': ['VDSL / 固定無線', 'VDSL / fixed wireless'],
  '短距铜线 / 无线接入': ['短距銅線 / 無線接取', 'Short-loop copper / wireless access'],
  '有线电视 (DOCSIS)': ['有線電視 (DOCSIS)', 'Cable (DOCSIS)'],
  'HFC 同轴接入': ['HFC 同軸接取', 'HFC coaxial access'],
  '光纤到户 (FTTH)': ['光纖到府 (FTTH)', 'Fiber to the home (FTTH)'],
  '移动蜂窝': ['行動蜂巢', 'Cellular mobile'],
  '千兆以太网': ['千兆乙太網路', 'Gigabit Ethernet'],
  '数据中心 / 园区网': ['資料中心 / 園區網路', 'Data center / campus'],
  '10 千兆以太网': ['10 千兆乙太網路', '10 Gigabit Ethernet'],
  '数据中心骨干': ['資料中心骨幹', 'Data center backbone'],
};

// 取词: 无命中回退 zh 原文 (与共享 ui-lang 行为一致)
export const bd = (locale: string, zh: string): string => {
  const hit = bdplangRows[zh];
  if (!hit) return zh;
  return locale === 'zh-TW' ? hit[0] : locale === 'en' ? hit[1] : zh;
};
export const bdT = (locale: string, zhTpl: string, vars?: Record<string, string | number>): string => {
  let out = bd(locale, zhTpl);
  if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return out;
};
