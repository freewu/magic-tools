import {
  DEFAULT_SWAP_INPUT, SWAP_PRESETS, buildDeploySteps, buildLimitsConfig, buildSwapScript,
  buildSysctlConfig, buildSystemdConfig, calcPlan, checkSwapRisks, currentSwapStatus, fmtGb,
  fmtInt, overallSwapRisk, recommendSwapGb, recommendSwappiness, validateSwapInput,
} from './lib';
import type { SwapUlimitInput } from './lib';

const mk = (patch: Partial<SwapUlimitInput>): SwapUlimitInput => ({ ...DEFAULT_SWAP_INPUT, ...patch });

describe('SwapUlimitPlanner lib', () => {
  test('默认输入的计算结果', () => {
    const plan = calcPlan(DEFAULT_SWAP_INPUT);
    expect(plan.recommendedSwapGb).toBe(8);
    expect(plan.plannedSwapGb).toBe(8);
    expect(plan.swapMb).toBe(8192);
    expect(plan.fdRaw).toBe(20000);
    expect(plan.fdWithRedundancy).toBe(24000);
    expect(plan.fdTotal).toBe(25024);
    expect(plan.nofileSoft).toBe(32768);
    expect(plan.nofileHard).toBe(65535);
    expect(plan.nprocSoft).toBe(4096);
    expect(plan.nprocHard).toBe(8192);
    expect(plan.fsNrOpen).toBe(1048576);
    expect(plan.fsFileMax).toBe(1048576);
    expect(currentSwapStatus(DEFAULT_SWAP_INPUT, plan)).toBe('未填写 / 不需要');
    expect(validateSwapInput(DEFAULT_SWAP_INPUT)).toEqual([]);
    expect(fmtInt(32768)).toBe('32,768');
    expect(fmtGb(8)).toBe('8 GB');
  });

  test('默认生成的脚本与配置关键内容', () => {
    const plan = calcPlan(DEFAULT_SWAP_INPUT);
    const script = buildSwapScript(DEFAULT_SWAP_INPUT, plan);
    expect(script).toContain('# 规划 Swap 大小：8 GB（8192 MB）');
    expect(script).toContain('sudo fallocate -l 8192M "/swapfile"');
    expect(script).toContain('sudo chmod 600 "/swapfile"');
    expect(script).toContain('grep -qE "^/swapfile[[:space:]]" /etc/fstab');
    expect(script).toContain('sudo sysctl -w vm.swappiness=10');
    expect(script).toContain('swapon --show');
    expect(buildSysctlConfig(DEFAULT_SWAP_INPUT, plan)).toContain('vm.swappiness = 10');
    expect(buildSysctlConfig(DEFAULT_SWAP_INPUT, plan)).toContain('fs.nr_open = 1048576');
    const limits = buildLimitsConfig(DEFAULT_SWAP_INPUT, plan);
    expect(limits).toContain('* soft nofile 32768');
    expect(limits).toContain('* hard nofile 65535');
    expect(limits).toContain('* hard nproc 8192');
    expect(limits).not.toContain('memlock');
    expect(buildSystemdConfig(DEFAULT_SWAP_INPUT, plan)).toContain('DefaultLimitNOFILE=65535');
    expect(buildDeploySteps(DEFAULT_SWAP_INPUT, plan)).toContain('sudo sysctl --system');
  });

  test('按内存分档推荐 Swap 与 swappiness', () => {
    expect(recommendSwapGb(2, 'general', false)).toBe(4);
    expect(recommendSwapGb(8, 'general', false)).toBe(8);
    expect(recommendSwapGb(64, 'general', false)).toBe(32);
    expect(recommendSwapGb(65, 'general', false)).toBe(16.3);
    expect(recommendSwapGb(128, 'general', false)).toBe(32);
    expect(recommendSwapGb(64, 'database', false)).toBe(8);
    expect(recommendSwapGb(100, 'database', false)).toBe(8);
    expect(recommendSwapGb(32, 'redis', false)).toBe(4);
    expect(recommendSwapGb(32, 'k8s', false)).toBe(0);
    expect(recommendSwapGb(32, 'desktop', false)).toBe(16);
    expect(recommendSwapGb(32, 'desktop', true)).toBe(35.2);
    expect(recommendSwappiness('database')).toBe(1);
    expect(recommendSwappiness('redis')).toBe(1);
    expect(recommendSwappiness('k8s')).toBe(0);
    expect(recommendSwappiness('desktop')).toBe(60);
    expect(recommendSwappiness('general')).toBe(10);
  });

  test('预设与参数切换后结果变化', () => {
    const k8s = SWAP_PRESETS.find((p) => p.key === 'k8s')!;
    const k8sInp = mk(k8s.patch);
    const k8sPlan = calcPlan(k8sInp);
    expect(k8sPlan.plannedSwapGb).toBe(0);
    expect(buildSwapScript(k8sInp, k8sPlan)).toContain('sudo swapoff -a');
    expect(checkSwapRisks(k8sInp, k8sPlan)).toEqual([]);

    const db = mk(SWAP_PRESETS.find((p) => p.key === 'database')!.patch);
    const dbPlan = calcPlan(db);
    expect(dbPlan.recommendedSwapGb).toBe(8);
    expect(dbPlan.plannedSwapGb).toBe(8);
    expect(buildSwapScript(db, dbPlan)).toContain('sudo lvcreate -L 8192M -n swap_lv vg0');

    const gw = mk(SWAP_PRESETS.find((p) => p.key === 'gateway')!.patch);
    const gwPlan = calcPlan(gw);
    expect(gwPlan.fdTotal).toBe(241024);
    expect(gwPlan.nofileSoft).toBe(262144);
    expect(gwPlan.nofileHard).toBe(524288);
    expect(gwPlan.fsNrOpen).toBe(1048576);

    const desktop = mk(SWAP_PRESETS.find((p) => p.key === 'desktop')!.patch);
    expect(calcPlan(desktop).recommendedSwapGb).toBe(35.2);
    expect(currentSwapStatus(desktop, calcPlan(desktop))).toContain('需要');
  });

  test('自定义 Swap 覆盖、分区与 memlock 输出', () => {
    const custom = mk({ customSwapGb: 4, currentSwapGb: 8, memlockUnlimited: true });
    const plan = calcPlan(custom);
    expect(plan.plannedSwapGb).toBe(4);
    expect(plan.currentSwapConfigured).toBe(true);
    expect(buildLimitsConfig(custom, plan)).toContain('* soft memlock unlimited');
    expect(buildSystemdConfig(custom, plan)).toContain('DefaultLimitMEMLOCK=infinity');
    const risks = checkSwapRisks(custom, plan);
    expect(risks.some((r) => r.text.includes('自定义 Swap'))).toBe(true);
    expect(risks.some((r) => r.text.includes('当前已配置 Swap'))).toBe(true);

    const part = mk({ swapKind: 'partition', swapPath: '/dev/sdb1', swappiness: 0 });
    const partPlan = calcPlan(part);
    const partScript = buildSwapScript(part, partPlan);
    expect(partScript).toContain('sudo mkswap "/dev/sdb1"');
    expect(partScript).toContain('blkid -s UUID -o value "/dev/sdb1"');
    expect(checkSwapRisks(part, partPlan).some((r) => r.level === 'high')).toBe(true);
    expect(overallSwapRisk(checkSwapRisks(part, partPlan))).toBe('high');
  });

  test('校验错误分支', () => {
    expect(validateSwapInput(mk({ ramGb: NaN }))).toContain('物理内存必须为大于 0 的数值');
    expect(validateSwapInput(mk({ ramGb: 5000 }))).toContain('物理内存不应超过 4096 GB');
    expect(validateSwapInput(mk({ swappiness: 101 }))).toContain('swappiness 必须为 0–100 的整数');
    expect(validateSwapInput(mk({ customSwapGb: -1 }))).toContain('自定义 Swap 大小不能为负数（0 表示按推荐）');
    expect(validateSwapInput(mk({ currentSwapGb: -1 }))).toContain('当前已配置 Swap 不能为负数（0 表示未填写）');
    expect(validateSwapInput(mk({ swapPath: 'swapfile' }))).toContain('swapfile 路径必须以 / 开头且为绝对路径（例如 /swapfile）');
    expect(validateSwapInput(mk({ swapPath: '/swapfile/' }))).toHaveLength(1);
    expect(validateSwapInput(mk({ swapKind: 'partition', swapPath: '/sdb1' }))).toContain('Swap 分区设备路径必须以 /dev/ 开头（例如 /dev/sdb1）');
    expect(validateSwapInput(mk({ swapKind: 'lvm', swapPath: '/dev/vg0' }))).toContain('LVM 逻辑卷路径格式应为 /dev/<vg>/<lv> 或 /dev/mapper/<vg>-<lv>');
    expect(validateSwapInput(mk({ swapKind: 'lvm', swapPath: '/dev/vg0/swap_lv' }))).toEqual([]);
    expect(validateSwapInput(mk({ hibernate: true, enableSwap: false }))).toContain('启用休眠时必须启用 Swap');
    expect(validateSwapInput(mk({ hibernate: true, customSwapGb: 4 }))).toContain('休眠要求 Swap 容量不小于 1.1× 物理内存');
    expect(validateSwapInput(mk({ hibernate: true }))).toEqual([]);
    expect(validateSwapInput(mk({ concurrency: 0 }))).toContain('最大并发连接数必须为大于 0 的整数');
    expect(validateSwapInput(mk({ fdPerConn: 0 }))).toContain('每连接占用 FD 数必须大于 0');
    expect(validateSwapInput(mk({ fdRedundancy: 500 }))).toContain('FD 预留冗余必须为 0–300 之间的数值');
    expect(validateSwapInput(mk({ nprocTarget: 0 }))).toContain('进程 / 线程数目标必须为大于 0 的整数');
    expect(validateSwapInput(mk({ limitsTarget: '' }))).toContain('limits.conf 生效对象不能为空');
    expect(validateSwapInput(mk({ limitsTarget: 'bad target!' }))).toContain('limits.conf 生效对象格式无效（仅支持 *、用户名或 @组名）');
    expect(validateSwapInput(mk({ limitsTarget: '@ops' }))).toEqual([]);
  });

  test('边界条件: 档位封顶与极端并发', () => {
    const huge = calcPlan(mk({ concurrency: 1000000, fdPerConn: 2, fdRedundancy: 20, nprocTarget: 300000 }));
    expect(huge.nofileSoft).toBe(1048576);
    expect(huge.nofileHard).toBe(1048576);
    expect(huge.nprocSoft).toBe(262144);
    expect(huge.nprocHard).toBe(262144);
    expect(checkSwapRisks(mk({ concurrency: 1000000, fdPerConn: 2 }), huge).some((r) => r.text.includes('nofile soft'))).toBe(true);
    const tiny = calcPlan(mk({ concurrency: 1, fdPerConn: 1, fdRedundancy: 0, nprocTarget: 100 }));
    expect(tiny.fdTotal).toBe(1025);
    expect(tiny.nofileSoft).toBe(2048);
    expect(tiny.nprocSoft).toBe(512);
    expect(tiny.nprocHard).toBe(1024);
  });

  test('风险提示覆盖典型场景', () => {
    const zero = mk({ swappiness: 0 });
    const zeroPlan = calcPlan(zero);
    expect(checkSwapRisks(zero, zeroPlan).some((r) => r.text.startsWith('vm.swappiness=0'))).toBe(true);
    const db = mk({ scenario: 'database', swappiness: 60, customSwapGb: 16 });
    const dbPlan = calcPlan(db);
    const dbRisks = checkSwapRisks(db, dbPlan);
    expect(dbRisks.some((r) => r.text.includes('数据库/缓存场景 swappiness'))).toBe(true);
    expect(dbRisks.some((r) => r.text.includes('规划 Swap 为'))).toBe(true);
    const mem = mk({ memlockUnlimited: true });
    expect(checkSwapRisks(mem, calcPlan(mem)).some((r) => r.text.includes('memlock unlimited'))).toBe(true);
  });
});
