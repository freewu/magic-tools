import {
  DEFAULT_DOCKER_DAEMON_INPUT, DOCKER_DAEMON_PRESETS, buildDaemonCheckCommands, buildDaemonConfig,
  buildDaemonDeployCommands, buildDaemonJson, checkDockerRisks, cidrContains, overallDockerRisk,
  parseCidr, parseLines, parseTokens, parseUlimit, validateDockerDaemon,
} from './lib';
import type { DockerDaemonInput } from './lib';

const cfg = (patch: Partial<DockerDaemonInput> = {}): DockerDaemonInput => ({ ...DEFAULT_DOCKER_DAEMON_INPUT, ...patch });
const err = (patch: Partial<DockerDaemonInput>) => validateDockerDaemon(cfg(patch)).join(' | ');

describe('DockerDaemonJsonGenerator 解析与校验', () => {
  test('行与词元解析', () => {
    expect(parseLines(' https://a.com \n\n https://b.com ')).toEqual([ 'https://a.com', 'https://b.com' ]);
    expect(parseTokens('223.5.5.5, 119.29.29.29 8.8.8.8')).toEqual([ '223.5.5.5', '119.29.29.29', '8.8.8.8' ]);
    expect(parseUlimit('65535:65535')).toEqual({ soft: 65535, hard: 65535 });
    expect(parseUlimit('1024')).toEqual({ soft: 1024, hard: 1024 });
    expect(parseUlimit('200:100')).toBeNull();
  });

  test('CIDR 解析与包含关系', () => {
    expect(parseCidr('172.17.0.1/16')).toMatchObject({ prefix: 16, start: parseCidr('172.17.0.0/16')!.start });
    expect(parseCidr('10.20.0.0/33')).toBeNull();
    expect(parseCidr('bad')).toBeNull();
    expect(cidrContains('172.17.0.1/16', '172.17.0.0/16')).toBe(true);
    expect(cidrContains('172.17.0.1/16', '172.17.1.0/24')).toBe(true);
    expect(cidrContains('172.17.0.1/16', '172.18.0.0/16')).toBe(false);
    expect(parseLines('')).toEqual([]);
  });

  test('默认输入校验通过', () => {
    expect(validateDockerDaemon(DEFAULT_DOCKER_DAEMON_INPUT)).toEqual([]);
  });

  test('数据目录与日志校验', () => {
    expect(err({ dataRoot: '' })).toContain('数据目录（data-root）不能为空');
    expect(err({ dataRoot: 'var/lib/docker' })).toContain('必须是绝对路径');
    expect(err({ dataRoot: '/var/lib/ docker' })).toContain('不能包含空白字符');
    expect(err({ maxSize: '100' })).toContain('max-size 格式无效');
    expect(err({ maxFile: '0' })).toContain('max-file 必须为正整数');
    expect(validateDockerDaemon(cfg({ logDriver: 'journald', maxSize: 'bad' }))).toEqual([]);
  });

  test('网桥与地址池校验', () => {
    expect(err({ bip: '172.17.0.1' })).toContain('bip）格式无效');
    expect(err({ fixedCidr: 'bad' })).toContain('fixed-cidr）格式无效');
    expect(err({ bip: '172.17.0.1/16', fixedCidr: '172.18.0.0/16' })).toContain('fixed-cidr 必须包含在 bip');
    expect(err({ bip: '172.17.0.1/16', fixedCidr: '172.17.0.0/16' })).toBe('');
    expect(err({ disableBridge: true, bip: '172.17.0.1/16' })).toContain('不能再配置 bip 与 fixed-cidr');
    expect(err({ addressPoolBase: 'bad' })).toContain('默认地址池 base 格式无效');
    expect(err({ addressPoolBase: '10.20.0.0/16' })).toContain('需同时填写子网大小 size');
    expect(err({ addressPoolBase: '10.20.0.0/16', addressPoolSize: '12' })).toContain('16 到 32 之间的整数');
    expect(err({ addressPoolBase: '10.20.0.0/24', addressPoolSize: '20' })).toContain('不能小于 base 的前缀长度');
    expect(err({ bip: '10.20.0.1/16', addressPoolBase: '10.20.0.0/16', addressPoolSize: '24' })).toContain('网段重叠');
    expect(err({ addressPoolSize: '24' })).toContain('需先填写 base 网段');
    expect(err({ addressPoolBase: '10.20.0.0/16', addressPoolSize: '24' })).toBe('');
  });

  test('镜像源、DNS 与资源限制校验', () => {
    expect(err({ registryMirrors: 'docker.m.daocloud.io' })).toContain('必须以 http:// 或 https:// 开头');
    expect(err({ registryMirrors: 'https://a.com\nhttps://b.com' })).toBe('');
    expect(err({ insecureRegistries: 'http://reg:5000' })).toContain('不安全仓库格式无效');
    expect(err({ insecureRegistries: 'reg.internal:5000\n10.0.0.0/8' })).toBe('');
    expect(err({ dns: '223.5.5.5, 300.1.1.1' })).toContain('DNS 服务器格式无效');
    expect(err({ dnsSearch: 'bad/domain' })).toContain('DNS 搜索域格式无效');
    expect(err({ maxConcurrentDownloads: '0' })).toContain('最大并发下载必须为正整数');
    expect(err({ maxConcurrentUploads: 'abc' })).toContain('最大并发上传必须为正整数');
    expect(err({ metricsAddr: '127.0.0.1' })).toContain('metrics-addr 格式无效');
    expect(err({ metricsAddr: '127.0.0.1:9323' })).toBe('');
  });

  test('default-ulimits 校验', () => {
    expect(err({ enableUlimits: true, ulimits: '' })).toContain('default-ulimits 的值不能为空');
    expect(err({ enableUlimits: true, ulimits: 'a:b' })).toContain('default-ulimits 格式无效');
    expect(err({ enableUlimits: true, ulimits: '100:50' })).toContain('Soft 不能大于 Hard');
    expect(err({ enableUlimits: true, ulimits: '65535:65535' })).toBe('');
  });
});

describe('DockerDaemonJsonGenerator 配置与命令生成', () => {
  test('默认输入输出与原站默认结果一致', () => {
    const out = buildDaemonJson(DEFAULT_DOCKER_DAEMON_INPUT);
    expect(out).toBe([
      '{',
      '  "data-root": "/var/lib/docker",',
      '  "storage-driver": "overlay2",',
      '  "log-driver": "json-file",',
      '  "log-opts": {',
      '    "max-size": "100m",',
      '    "max-file": "3"',
      '  },',
      '  "live-restore": true',
      '}',
    ].join('\n'));
  });

  test('切换参数后配置变化', () => {
    const out = buildDaemonConfig(cfg({
      storageDriver: 'btrfs', cgroupDriver: 'systemd', logDriver: 'local',
    }));
    expect(out['storage-driver']).toBe('btrfs');
    expect(out['exec-opts']).toEqual([ 'native.cgroupdriver=systemd' ]);
    expect(out['log-driver']).toBe('local');

    const journald = buildDaemonConfig(cfg({ logDriver: 'journald', maxSize: '100m', maxFile: '3' }));
    expect(journald['log-opts']).toBeUndefined();

    const noRotation = buildDaemonConfig(cfg({ maxSize: '', maxFile: '' }));
    expect(noRotation['log-opts']).toBeUndefined();

    const noLive = buildDaemonConfig(cfg({ liveRestore: false }));
    expect(noLive['live-restore']).toBeUndefined();

    const net = buildDaemonConfig(cfg({
      bip: '172.30.0.1/16', fixedCidr: '172.30.0.0/16', disableBridge: false,
      iptables: false, ipForward: false, ipMasq: false, userlandProxy: false,
      addressPoolBase: '10.30.0.0/16', addressPoolSize: '24',
      registryMirrors: 'https://mirror.example.com', insecureRegistries: 'reg.internal:5000\n10.0.0.0/8',
      dns: '1.1.1.1, 8.8.8.8', dnsSearch: 'example.internal',
      maxConcurrentDownloads: '5', maxConcurrentUploads: '6',
      metricsAddr: '127.0.0.1:9323', noNewPrivileges: true,
      enableUlimits: true, ulimits: '65535:65535', experimental: true,
    }));
    expect(net['bip']).toBe('172.30.0.1/16');
    expect(net['fixed-cidr']).toBe('172.30.0.0/16');
    expect(net['default-address-pools']).toEqual([ { base: '10.30.0.0/16', size: 24 } ]);
    expect(net['iptables']).toBe(false);
    expect(net['ip-forward']).toBe(false);
    expect(net['ip-masq']).toBe(false);
    expect(net['userland-proxy']).toBe(false);
    expect(net['registry-mirrors']).toEqual([ 'https://mirror.example.com' ]);
    expect(net['insecure-registries']).toEqual([ 'reg.internal:5000', '10.0.0.0/8' ]);
    expect(net['dns']).toEqual([ '1.1.1.1', '8.8.8.8' ]);
    expect(net['dns-search']).toEqual([ 'example.internal' ]);
    expect(net['max-concurrent-downloads']).toBe(5);
    expect(net['max-concurrent-uploads']).toBe(6);
    expect(net['metrics-addr']).toBe('127.0.0.1:9323');
    expect(net['no-new-privileges']).toBe(true);
    expect(net['default-ulimits']).toEqual({ nofile: { Name: 'nofile', Hard: 65535, Soft: 65535 } });
    expect(net['experimental']).toBe(true);
  });

  test('五套预设的配置差异与合法性', () => {
    expect(DOCKER_DAEMON_PRESETS.length).toBe(5);
    for (const p of DOCKER_DAEMON_PRESETS) {
      expect(validateDockerDaemon(cfg(p.patch))).toEqual([]);
    }
    const logrotate = buildDaemonConfig(cfg(DOCKER_DAEMON_PRESETS[1].patch));
    expect((logrotate['log-opts'] as Record<string, string>)['max-file']).toBe('5');

    const k8s = buildDaemonConfig(cfg(DOCKER_DAEMON_PRESETS[2].patch));
    expect(k8s['exec-opts']).toEqual([ 'native.cgroupdriver=systemd' ]);
    expect(k8s['userland-proxy']).toBe(false);
    expect(k8s['default-address-pools']).toEqual([ { base: '10.20.0.0/16', size: 24 } ]);

    const mirror = buildDaemonJson(cfg(DOCKER_DAEMON_PRESETS[3].patch));
    expect(mirror).toContain('"registry-mirrors"');
    expect(mirror).toContain('https://docker.m.daocloud.io');

    const sec = buildDaemonConfig(cfg(DOCKER_DAEMON_PRESETS[4].patch));
    expect(sec['log-driver']).toBe('local');
    expect(sec['no-new-privileges']).toBe(true);
    expect(sec['metrics-addr']).toBe('127.0.0.1:9323');
    expect(sec['experimental']).toBe(true);
  });

  test('部署与排查命令', () => {
    const dep = buildDaemonDeployCommands(DEFAULT_DOCKER_DAEMON_INPUT);
    expect(dep).toContain('sudo cp /etc/docker/daemon.json /etc/docker/daemon.json.bak');
    expect(dep).toContain('sudo dockerd --validate --config-file /etc/docker/daemon.json');
    expect(dep).toContain('无需迁移数据目录');
    expect(dep).toContain('sudo systemctl daemon-reload && sudo systemctl restart docker');
    expect(dep).toContain('docker info --format');
    expect(dep).toContain('cp /etc/docker/daemon.json.bak /etc/docker/daemon.json');

    const moved = buildDaemonDeployCommands(cfg({ dataRoot: '/data/docker' }));
    expect(moved).toContain('sudo rsync -aP /var/lib/docker/ /data/docker/');

    const chk = buildDaemonCheckCommands(cfg({ dataRoot: '/data/docker' }));
    expect(chk).toContain('sudo du -sh /data/docker');
    expect(chk).toContain('grep -R "ExecStart" /etc/systemd/system/docker.service.d/');
    expect(chk).toContain('journalctl -u docker -n 100 --no-pager');
    expect(buildDaemonCheckCommands()).toContain('sudo du -sh /var/lib/docker');
  });
});

describe('DockerDaemonJsonGenerator 风险检查', () => {
  test('默认输入仅低风险', () => {
    const risks = checkDockerRisks(DEFAULT_DOCKER_DAEMON_INPUT);
    expect(risks.every((x) => x.level === 'low')).toBe(true);
    expect(risks.some((x) => x.text.includes('live-restore'))).toBe(true);
    expect(overallDockerRisk(risks)).toBe('low');
  });

  test('高风险与中风险项', () => {
    const noProxy = checkDockerRisks(cfg({ iptables: false, userlandProxy: false }));
    expect(noProxy.some((x) => x.level === 'high' && x.text.includes('同时关闭 iptables 与 userland-proxy'))).toBe(true);
    expect(overallDockerRisk(noProxy)).toBe('high');

    const none = checkDockerRisks(cfg({ logDriver: 'none' }));
    expect(none.some((x) => x.level === 'high' && x.text.includes('日志驱动 none'))).toBe(true);

    const ipt = checkDockerRisks(cfg({ iptables: false }));
    expect(ipt.some((x) => x.level === 'medium' && x.text.includes('关闭 iptables'))).toBe(true);

    const vfs = checkDockerRisks(cfg({ storageDriver: 'vfs' }));
    expect(vfs.some((x) => x.level === 'medium' && x.text.includes('vfs'))).toBe(true);

    const noRot = checkDockerRisks(cfg({ maxFile: '' }));
    expect(noRot.some((x) => x.level === 'medium' && x.text.includes('未完整配置日志轮转'))).toBe(true);

    const moved = checkDockerRisks(cfg({ dataRoot: '/data/docker' }));
    expect(moved.some((x) => x.level === 'medium' && x.vars?.path === '/data/docker')).toBe(true);

    expect(checkDockerRisks(cfg({ disableBridge: true })).some((x) => x.text.includes('bridge: none'))).toBe(true);
    expect(checkDockerRisks(cfg({ ipForward: false })).some((x) => x.text.includes('关闭 ip-forward'))).toBe(true);
    expect(checkDockerRisks(cfg({ ipMasq: false })).some((x) => x.text.includes('关闭 ip-masq'))).toBe(true);
    expect(checkDockerRisks(cfg({ registryMirrors: 'http://mirror.example.com' })).some((x) => x.level === 'medium' && x.text.includes('明文'))).toBe(true);
    expect(checkDockerRisks(cfg({ insecureRegistries: 'reg.internal:5000' })).some((x) => x.level === 'medium' && x.text.includes('insecure-registries'))).toBe(true);
    expect(checkDockerRisks(cfg({ metricsAddr: '0.0.0.0:9323' })).some((x) => x.level === 'medium' && x.text.includes('非回环地址'))).toBe(true);
    expect(checkDockerRisks(cfg({ cgroupDriver: 'cgroupfs' })).some((x) => x.text.includes('cgroupfs'))).toBe(true);
    expect(checkDockerRisks(cfg({ logDriver: 'journald' })).some((x) => x.text.includes('不写入本地文件'))).toBe(true);
    expect(checkDockerRisks(cfg({ noNewPrivileges: true })).some((x) => x.text.includes('no-new-privileges'))).toBe(true);
    expect(checkDockerRisks(cfg({ enableUlimits: true })).some((x) => x.text.includes('default-ulimits'))).toBe(true);
    expect(checkDockerRisks(cfg({ experimental: true })).some((x) => x.text.includes('experimental'))).toBe(true);
    expect(checkDockerRisks(cfg({ metricsAddr: '127.0.0.1:9323' })).some((x) => x.level === 'low' && x.text.includes('已开启 metrics-addr'))).toBe(true);
    expect(overallDockerRisk([])).toBe('low');
  });
});
