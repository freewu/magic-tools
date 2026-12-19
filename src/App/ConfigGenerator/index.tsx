import { Alert, Button, Card, Input, Select, Space, Typography, message } from 'antd';
import { useMemo, useState } from 'react';
import { copyTextToClipboard } from '../../lib';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import { CONFIG_TYPE_LIST, DEVICE_LIST, generateConfig } from './lib';
import type { ConfigType, DeviceKey } from './lib';

const { Text } = Typography;
const { TextArea } = Input;

const ConfigGenerator: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ device, setDevice ] = useState<DeviceKey>('cisco-router');
  const [ type, setType ] = useState<ConfigType>('basic');
  const [ hostname, setHostname ] = useState('R1');
  const [ notice, contextHolder ] = message.useMessage();

  const config = useMemo(() => generateConfig(device, type, hostname), [ device, type, hostname ]);

  const copy = () => {
    copyTextToClipboard(config);
    notice.success(t('已复制'));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {contextHolder}
      <Alert
        type="info"
        showIcon
        message={t('配置生成器')}
        description={t('支持华为（Huawei）、华三（H3C）、思科（Cisco）等主流厂商设备配置，包括接口配置、VLAN、路由、ACL、NAT 等。')}
      />
      <Card size="small" title={t('生成路由器/交换机配置模板')}>
        <Space wrap align="center">
          <label>{t('设备类型')}</label>
          <Select<DeviceKey>
            style={{ width: 170 }}
            value={device}
            onChange={setDevice}
            options={DEVICE_LIST.map((d) => ({ value: d.key, label: t(d.label) }))}
          />
          <label>{t('配置类型')}</label>
          <Select<ConfigType>
            style={{ width: 150 }}
            value={type}
            onChange={setType}
            options={CONFIG_TYPE_LIST.map((d) => ({ value: d.key, label: t(d.label) }))}
          />
          <label>{t('主机名')}</label>
          <Input style={{ width: 170 }} value={hostname} onChange={(e) => setHostname(e.target.value)} />
        </Space>
      </Card>
      <Card
        size="small"
        title={t('生成的配置')}
        extra={<Button type="primary" size="small" onClick={copy}>{t('复制配置')}</Button>}
      >
        <TextArea
          readOnly
          rows={22}
          value={config}
          style={{ fontFamily: 'monospace', fontSize: 13 }}
        />
        <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
          {t('示例网段与口令仅为占位, 上线前请按实际规划修改。')}
        </Text>
      </Card>
    </Space>
  );
};

export default ConfigGenerator;
