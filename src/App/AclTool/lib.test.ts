import { parseAcl, buildAclConfig, ACL_SAMPLE } from './lib';

describe('AclTool', () => {
  test('解析规则与通配符转 CIDR', () => {
    const r = parseAcl('permit tcp 192.168.1.0 0.0.0.255 any eq 80\nhost nope\ndeny ip host 10.0.0.1 10.0.0.0 0.0.0.255');
    expect(r.rules).toHaveLength(2);
    expect(r.rules[0].src.cidr).toBe('192.168.1.0/24');
    expect(r.rules[0].dst.kind).toBe('any');
    expect(r.rules[0].port).toBe('80');
    expect(r.rules[1].src.kind).toBe('host');
    expect(r.errors.length).toBeGreaterThan(0);
  });

  test('检测 permit/deny 冲突', () => {
    const r = parseAcl('permit ip 192.168.1.0 0.0.0.255 any\ndeny ip 192.168.1.10 host 8.8.8.8');
    expect(r.conflicts).toHaveLength(1);
    expect(r.conflicts[0].a).toBe(1);
    expect(r.conflicts[0].b).toBe(2);
  });

  test('生成配置参考与示例', () => {
    const r = parseAcl(ACL_SAMPLE);
    expect(r.rules).toHaveLength(3);
    expect(r.errors).toHaveLength(1);
    const cisco = buildAclConfig(r.rules, 'cisco');
    expect(cisco).toContain('access-list 100 permit tcp 192.168.1.0 0.0.0.255 any eq 80');
    const huawei = buildAclConfig(r.rules, 'huawei');
    expect(huawei).toContain('acl number 3000');
    expect(huawei).toContain('rule 5 permit tcp source 192.168.1.0 0.0.0.255 destination any');
    expect(buildAclConfig([], 'cisco')).toBe('');
  });
});
