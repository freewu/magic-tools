import { Alert, Button, Card, Checkbox, Input, InputNumber, Select, Space, Tabs, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u, uT } from './lang';
import {
  ARCH_OPTIONS, AUDIT_PRESETS, AUDIT_RISK_LABEL, AUDIT_NOTES, DEFAULT_AUDIT_INPUT,
  SYSCALL_GROUPS, WATCH_GROUP_ORDER, WATCH_PRESETS, archLabel, buildAuditRules,
  buildDeployCommands, buildQueryCommands, checkAuditRisks, overallAuditRisk,
  validateAuditInput,
} from './lib';
import type { AuditArch, AuditInput, FailureMode, RiskLevel } from './lib';

const { Text } = Typography;

const RISK_COLOR: Record<RiskLevel, string> = { high: 'red', medium: 'orange', low: 'green' };

const AuditdRulesGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const tt = (zh: string, vars?: Record<string, string | number>) => uT(locale, zh, vars);
  const [ inp, setInp ] = useState<AuditInput>(DEFAULT_AUDIT_INPUT);
  const [ activeTab, setActiveTab ] = useState('rules');
  const [ newWatch, setNewWatch ] = useState({ path: '', perm: 'wa', key: 'custom' });
  const [ notice, contextHolder ] = message.useMessage();

  const patch = (p: Partial<AuditInput>) => setInp((c) => ({ ...c, ...p }));

  const issues = useMemo(() => validateAuditInput(inp), [ inp ]);
  const errors = useMemo(() => issues.filter((x) => x.level === 'error'), [ issues ]);
  const warnings = useMemo(() => issues.filter((x) => x.level === 'warning'), [ issues ]);
  const rules = useMemo(() => buildAuditRules(inp), [ inp ]);
  const deploy = useMemo(() => buildDeployCommands(inp), [ inp ]);
  const query = useMemo(() => buildQueryCommands(inp), [ inp ]);
  const risks = useMemo(() => checkAuditRisks(inp), [ inp ]);
  const riskLevel = overallAuditRisk(risks);

  const copy = (text: string) => {
    copyTextToClipboard(text);
    notice.success(t('已复制'));
  };

  const applyPreset = (p: Partial<AuditInput>) => {
    setInp({ ...DEFAULT_AUDIT_INPUT, ...p });
    setActiveTab('rules');
  };

  const toggleWatch = (id: string, checked: boolean) => {
    patch({
      watchIds: checked
        ? (inp.watchIds.includes(id) ? inp.watchIds : [ ...inp.watchIds, id ])
        : inp.watchIds.filter((x) => x !== id),
    });
  };

  const addCustomWatch = () => {
    if (!newWatch.path.trim()) {
      notice.warning(t('请输入自定义 watch 路径'));
      return;
    }
    patch({
      customWatches: [ ...inp.customWatches, { path: newWatch.path.trim(), perm: newWatch.perm.trim() || 'wa', key: newWatch.key.trim() || 'custom' } ],
    });
    setNewWatch({ path: '', perm: 'wa', key: 'custom' });
  };

  const removeCustomWatch = (idx: number) => {
    patch({ customWatches: inp.customWatches.filter((_, i) => i !== idx) });
  };

  const toggleSyscall = (id: string, checked: boolean) => {
    patch({
      syscallIds: checked
        ? (inp.syscallIds.includes(id) ? inp.syscallIds : [ ...inp.syscallIds, id ])
        : inp.syscallIds.filter((x) => x !== id),
    });
  };

  const activeResult = activeTab === 'rules' ? rules : activeTab === 'deploy' ? deploy : query;

  const customWatchRows = inp.customWatches.map((w, idx) => (
    <Space key={`${w.path}-${idx}`} size={8}>
      <Text code>{w.path}</Text>
      <Text type="secondary" style={{ fontSize: 12 }}>-p {w.perm} -k {w.key}</Text>
      <Button size="small" danger onClick={() => removeCustomWatch(idx)}>{t('删除')}</Button>
    </Space>
  ));

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('auditd 审计规则生成器')}
        description={t('可视化生成 Linux auditd 规则文件，覆盖文件监控、系统调用、特权命令与全局控制，附部署验证与查询命令')}
      />

      <Card size="small" title={t('场景预设')}>
        <Space wrap size={[ 8, 8 ]}>
          {AUDIT_PRESETS.map((p) => {
            const merged = { ...DEFAULT_AUDIT_INPUT, ...p.patch };
            const stats = tt('{w} 个 watch · {s} 组 syscall · 缓冲 {b}', {
              w: merged.watchIds.length, s: merged.syscallIds.length, b: merged.backlog,
            }) + (merged.lockRules ? ' · ' + t('规则锁定') : '');
            return (
              <Button
                key={p.key}
                style={{ height: 'auto', padding: '8px 12px', textAlign: 'left' }}
                onClick={() => applyPreset(p.patch)}
              >
                <div><Text strong>{t(p.label)}</Text></div>
                <div><Text type="secondary" style={{ fontSize: 12 }}>{stats}</Text></div>
              </Button>
            );
          })}
        </Space>
      </Card>

      <Card size="small" title={t('全局控制与架构')}>
        <Space wrap size={[ 16, 12 ]}>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('主机架构')}</Text>
            <Select
              value={inp.arch}
              style={{ width: 240 }}
              onChange={(v: AuditArch) => patch({ arch: v })}
              options={ARCH_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('backlog 缓冲区（-b）')}</Text>
            <InputNumber value={inp.backlog} style={{ width: 150 }} onChange={(v) => patch({ backlog: typeof v === 'number' ? v : 0 })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('失败模式（-f）')}</Text>
            <Select
              value={inp.failureMode}
              style={{ width: 220 }}
              onChange={(v: FailureMode) => patch({ failureMode: v })}
              options={[
                { value: 0, label: t('0 · 静默丢弃') },
                { value: 1, label: t('1 · printk 告警（推荐）') },
                { value: 2, label: t('2 · panic 内核崩溃') },
              ]}
            />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('消息速率限制（-r，0 为不限）')}</Text>
            <InputNumber value={inp.rateLimit} style={{ width: 150 }} onChange={(v) => patch({ rateLimit: typeof v === 'number' ? v : 0 })} />
          </span>
          <span>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{t('backlog 等待时间（毫秒）')}</Text>
            <InputNumber value={inp.backlogWait} style={{ width: 150 }} onChange={(v) => patch({ backlogWait: typeof v === 'number' ? v : 0 })} />
          </span>
        </Space>
        <Space direction="vertical" size={6} style={{ marginTop: 12 }}>
          <Checkbox checked={inp.clearRules} onChange={(e) => patch({ clearRules: e.target.checked })}>{t('开头 -D 清空已有规则')}</Checkbox>
          <Checkbox checked={inp.loginuidImmutable} onChange={(e) => patch({ loginuidImmutable: e.target.checked })}>{t('--loginuid-immutable 固定登录审计 UID')}</Checkbox>
          <Checkbox checked={inp.lockRules} onChange={(e) => patch({ lockRules: e.target.checked })}>{t('末尾 -e 2 锁定规则（修改需重启）')}</Checkbox>
        </Space>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
          {t('printk：在内核日志打印告警（推荐）。缓冲区常用 8192–32768；-r 0 表示不限制消息速率（推荐）。生成规则会按主机架构为每个系统调用规则同时输出 arch=b64 与 arch=b32。')}
        </Text>
      </Card>

      <Card
        size="small"
        title={t('文件与目录监控（watch）')}
        extra={(
          <Space size={8}>
            <Text type="secondary">{tt('已选 {n} / {total}', { n: inp.watchIds.length, total: WATCH_PRESETS.length })}</Text>
            <Button size="small" onClick={() => patch({ watchIds: WATCH_PRESETS.map((w) => w.id) })}>{t('全选')}</Button>
            <Button size="small" onClick={() => patch({ watchIds: [] })}>{t('清空')}</Button>
          </Space>
        )}
      >
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          {WATCH_GROUP_ORDER.map((group) => {
            const items = WATCH_PRESETS.filter((w) => w.group === group);
            return (
              <div key={group}>
                <Text strong style={{ display: 'block', marginBottom: 6 }}>{t(group)}</Text>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 8 }}>
                  {items.map((w) => (
                    <Checkbox
                      key={w.id}
                      checked={inp.watchIds.includes(w.id)}
                      style={{ alignItems: 'flex-start', marginLeft: 0 }}
                      onChange={(e) => toggleWatch(w.id, e.target.checked)}
                    >
                      <div>
                        <Text strong>{t(w.name)}</Text>
                        <Text code style={{ marginLeft: 6 }}>{w.path}</Text>
                      </div>
                      <div>
                        <Text type="secondary" style={{ fontSize: 12 }}>{t(w.desc)} · {t('权限')} </Text>
                        <Text code style={{ fontSize: 12 }}>{w.perm}</Text>
                        <Text type="secondary" style={{ fontSize: 12 }}> · key </Text>
                        <Text code style={{ fontSize: 12 }}>{w.key}</Text>
                      </div>
                    </Checkbox>
                  ))}
                </div>
              </div>
            );
          })}

          <div>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>{t('自定义 watch 路径')}</Text>
            <Space wrap size={[ 8, 8 ]}>
              <Input
                value={newWatch.path}
                style={{ width: 280 }}
                placeholder="/etc/myapp/config"
                onChange={(e) => setNewWatch((c) => ({ ...c, path: e.target.value }))}
              />
              <Input
                value={newWatch.perm}
                style={{ width: 80 }}
                placeholder="wa"
                onChange={(e) => setNewWatch((c) => ({ ...c, perm: e.target.value }))}
              />
              <Input
                value={newWatch.key}
                style={{ width: 120 }}
                placeholder="custom"
                onChange={(e) => setNewWatch((c) => ({ ...c, key: e.target.value }))}
              />
              <Button onClick={addCustomWatch}>{t('添加路径')}</Button>
            </Space>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
              {t('（可选，同一路径不要与预置规则重复）')}
            </Text>
            <div style={{ marginTop: 6 }}>
              {inp.customWatches.length === 0 ? (
                <Text type="secondary" style={{ fontSize: 12 }}>{t('暂无自定义 watch。可添加业务配置、证书、密钥目录等需要监控写入与属性变更的路径。')}</Text>
              ) : customWatchRows}
            </div>
          </div>

          <Text type="secondary" style={{ fontSize: 12 }}>
            {t('watch 权限：r 读取、w 写入、x 执行、a 属性变更；修改文件通常使用 -p wa。目录 watch 不会递归监控子目录，子目录需要单独添加。')}
          </Text>
        </Space>
      </Card>

      <Card
        size="small"
        title={t('系统调用与特权命令规则')}
        extra={(
          <Text type="secondary">
            {tt('已选 {n} / {total} 组', { n: inp.syscallIds.length, total: SYSCALL_GROUPS.length })}
          </Text>
        )}
      >
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          {SYSCALL_GROUPS.map((g) => (
            <Checkbox
              key={g.id}
              checked={inp.syscallIds.includes(g.id)}
              style={{ alignItems: 'flex-start', marginLeft: 0 }}
              onChange={(e) => toggleSyscall(g.id, e.target.checked)}
            >
              <div><Text strong>{t(g.label)}</Text></div>
              <div><Text type="secondary" style={{ fontSize: 12 }}>{t(g.desc)}</Text></div>
            </Checkbox>
          ))}
        </Space>

        {inp.syscallIds.includes('privileged') && (
          <div style={{ marginTop: 12 }}>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
              {t('特权命令路径列表（每行一个，生成 path + perm=x 规则，key=privileged）')}
            </Text>
            <Input.TextArea
              rows={8}
              value={inp.privilegedPaths}
              spellCheck={false}
              style={{ fontFamily: 'monospace' }}
              onChange={(e) => patch({ privilegedPaths: e.target.value })}
            />
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
              {t('这些规则要求路径真实存在：不同发行版可能位于 /usr/sbin 或 /sbin，未安装 sudo / polkit 等组件的精简系统请先删除不存在的路径；部署步骤会自动生成路径存在性检查命令。')}
            </Text>
          </div>
        )}

        <div style={{ marginTop: 12 }}>
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
            {t('自定义规则（高级）')}
          </Text>
          <div style={{ marginBottom: 4 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>{t('每行一条 audit 规则，原样追加到生成文件末尾')}</Text>
          </div>
          <Input.TextArea
            rows={3}
            value={inp.customRules}
            spellCheck={false}
            style={{ fontFamily: 'monospace' }}
            placeholder={'-w /etc/myapp/config -p wa -k myapp'}
            onChange={(e) => patch({ customRules: e.target.value })}
          />
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
            {t('支持 -w、-a、-A、-W 等 auditctl 规则语法；以 # 开头的注释行也会原样保留。不要在自定义规则里重复添加 -D 或 -e 2。')}
          </Text>
        </div>
      </Card>

      <Card
        size="small"
        title={t('校验结果')}
        extra={(
          <Text type={errors.length > 0 ? 'danger' : 'secondary'}>
            {tt('共 {total} 条（错误 {err} / 警告 {warn}）', { total: issues.length, err: errors.length, warn: warnings.length })}
          </Text>
        )}
      >
        {issues.length === 0 ? (
          <Text type="secondary">{t('校验通过，未发现错误或警告。')}</Text>
        ) : (
          <Space direction="vertical" size={6} style={{ width: '100%' }}>
            {issues.map((it, i) => (
              <div key={`${it.level}-${i}`}>
                <Tag color={it.level === 'error' ? 'red' : 'orange'}>
                  {it.level === 'error' ? t('错误') : t('警告')}
                </Tag>
                <Text>{tt(it.text, it.vars)}</Text>
              </div>
            ))}
          </Space>
        )}
      </Card>

      {errors.length === 0 && (
        <Card
          size="small"
          title={t('生成结果')}
          extra={<Button type="primary" size="small" onClick={() => copy(activeResult)}>{t('复制')}</Button>}
        >
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={[
              {
                key: 'rules',
                label: 'audit.rules',
                children: (
                  <pre style={{ margin: '8px 0', padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
                    {rules}
                  </pre>
                ),
              },
              {
                key: 'deploy',
                label: t('部署与验证'),
                children: (
                  <pre style={{ margin: '8px 0', padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
                    {deploy}
                  </pre>
                ),
              },
              {
                key: 'query',
                label: t('查询命令'),
                children: (
                  <pre style={{ margin: '8px 0', padding: 12, background: 'rgba(127,127,127,0.08)', borderRadius: 4, fontSize: 12, overflowX: 'auto' }}>
                    {query}
                  </pre>
                ),
              },
            ]}
          />
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
            {t('规则文件建议保存为 /etc/audit/rules.d/audit.rules 后执行 sudo augenrules --load；老系统或未启用 augenrules 时可直接写入 /etc/audit/audit.rules 并重启 auditd。')}
          </Text>
        </Card>
      )}

      <Card size="small" title={t('说明与安全建议')}>
        <Space direction="vertical" size={8} style={{ width: '100%' }}>
          <div>
            <Text strong>{t('风险等级')}：</Text>
            <Tag color={RISK_COLOR[riskLevel]}>{t(AUDIT_RISK_LABEL[riskLevel])}</Tag>
          </div>
          {risks.map((x, i) => (
            <div key={`${x.level}-${i}`}>
              <Tag color={RISK_COLOR[x.level]}>{t(AUDIT_RISK_LABEL[x.level])}</Tag>
              <Text>{t(x.text)}</Text>
            </div>
          ))}
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {AUDIT_NOTES.map((note) => <li key={note}>{t(note)}</li>)}
          </ul>
        </Space>
      </Card>
    </Space>
  );
};

export default AuditdRulesGenerator;
