import {
  DEFAULT_QUOTA_INPUT, buildQuotaCommands, computeQuotaPlan, estimateInodes, formatFileCount,
  formatGB, suggestedBytesPerInode, validateQuotaInput,
} from './lib';

describe('QuotaPlanner', () => {
  test('默认 50 用户 × 20GB 的估算结果', () => {
    const plan = computeQuotaPlan(DEFAULT_QUOTA_INPUT);
    expect(plan.quotaTotalGB).toBe(1000);
    expect(plan.neededPhysicalGB).toBeCloseTo(1100, 6);
    expect(plan.requiredFiles).toBe(1000000);
    expect(plan.avgUsageGB).toBeCloseTo(488.28125, 4);
    expect(plan.inodeAvailable).toBe(72089600);
    expect(plan.inodeMargin).toBe(71089600);
    expect(plan.capacityFiles).toBe(2048000);
    expect(plan.capacityEnough).toBe(true);
    expect(plan.inodeEnough).toBe(true);
    expect(plan.verdict).toBe('ok');
    expect(estimateInodes(1024)).toBe(67108864);
  });

  test('格式化容量与数量', () => {
    expect(formatGB(512)).toBe('512 GB');
    expect(formatGB(1024)).toBe('1 TB');
    expect(formatGB(1536)).toBe('1.5 TB');
    expect(formatGB(1100)).toBe('1.07 TB');
    expect(formatFileCount(1000000)).toBe('100 万');
    expect(formatFileCount(2048000)).toBe('204.8 万');
    expect(formatFileCount(72817800)).toBe('7281.78 万');
    expect(formatFileCount(100000000)).toBe('1 亿');
    expect(formatFileCount(500)).toBe('500');
  });

  test('手动 inode 上限触发 inode / 容量 / 双缺口', () => {
    const inode = computeQuotaPlan({ ...DEFAULT_QUOTA_INPUT, inodeMode: 'manual', inodeLimit: 500000 });
    expect(inode.inodeAvailable).toBe(500000);
    expect(inode.inodeMargin).toBe(-500000);
    expect(inode.verdict).toBe('inode');

    const capacityInput = {
      ...DEFAULT_QUOTA_INPUT, inodeMode: 'manual' as const, inodeLimit: 1000000000,
      filesPerUser: 100000, avgFileSizeKB: 2048,
    };
    const capacity = computeQuotaPlan(capacityInput);
    expect(capacity.capacityEnough).toBe(false);
    expect(capacity.inodeEnough).toBe(true);
    expect(capacity.verdict).toBe('capacity');

    const both = computeQuotaPlan({ ...capacityInput, inodeLimit: 1 });
    expect(both.verdict).toBe('both');
  });

  test('输入校验', () => {
    const errors = validateQuotaInput({
      ...DEFAULT_QUOTA_INPUT, users: 0, quotaPerUserGB: 0, reservePct: 95,
      filesPerUser: 0, avgFileSizeKB: 0, inodeMode: 'manual', inodeLimit: 0,
      mountPoint: 'data', device: 'sdb',
    });
    expect(errors).toHaveLength(8);
    expect(errors).toContain('用户数必须是大于 0 的整数');
    expect(errors).toContain('单用户容量配额必须大于 0');
    expect(errors).toContain('容量预留比例应在 0-90 之间');
    expect(errors).toContain('单用户文件数必须是大于 0 的整数');
    expect(errors).toContain('平均文件大小必须大于 0');
    expect(errors).toContain('手动 inode 上限必须是大于 0 的整数');
    expect(errors).toContain('挂载点必须以 / 开头');
    expect(errors).toContain('设备路径必须以 / 开头');
    expect(validateQuotaInput({ ...DEFAULT_QUOTA_INPUT, inodeMode: 'manual', inodeLimit: 0 }))
      .toContain('手动 inode 上限必须是大于 0 的整数');
  });

  test('ext4 / xfs 配额命令与 inode 建议值', () => {
    const ext4 = buildQuotaCommands(DEFAULT_QUOTA_INPUT);
    expect(ext4).toContain('mkfs.ext4 -i 65536 -I 256 /dev/sdb1');
    expect(ext4).toContain('mount -o remount,usrquota,grpquota /data');
    expect(ext4).toContain('quotacheck -cum /data && quotaon -vug /data');
    expect(ext4).toContain('setquota -u <用户> 20G 22G 20000 22000 /data');
    expect(ext4).toContain('repquota -a | grep /data');
    expect(ext4).toContain('df -h /data && df -i /data');

    const xfs = buildQuotaCommands({ ...DEFAULT_QUOTA_INPUT, fs: 'xfs' });
    expect(xfs).toContain('mkfs.xfs -f /dev/sdb1');
    expect(xfs).not.toContain('mkfs.ext4');
    expect(xfs).toContain("xfs_quota -x -c 'enable' /data");
    expect(xfs).toContain("xfs_quota -x -c 'limit -u bsoft=20G bhard=22G isoft=20000 ihard=22000 <用户>' /data");
    expect(xfs).toContain("xfs_quota -x -c 'report -uh' /data");

    expect(suggestedBytesPerInode(512)).toBe(65536);
    expect(suggestedBytesPerInode(1)).toBe(16384);
    expect(suggestedBytesPerInode(16384)).toBe(1048576);
  });
});
