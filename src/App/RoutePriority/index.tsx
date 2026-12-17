import { Alert, Button, Card, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useLocale } from '../../hook/locale-context';
import { u } from './lang';
import { ROUTE_PRIORITIES, sortRoutePriorities, moveRouteRow, findEqualPriorities } from './lib';
import type { RoutePriorityRow } from './lib';

const { Text } = Typography;

const RoutePriority: React.FC = () => {
  const { locale } = useLocale();
  const t = (zh: string) => u(locale, zh);
  const [ rows, setRows ] = useState<RoutePriorityRow[]>(ROUTE_PRIORITIES);
  const [ dragIndex, setDragIndex ] = useState<number | null>(null);
  const equalCisco = useMemo(() => findEqualPriorities(rows, 'cisco'), [ rows ]);
  const equalHuawei = useMemo(() => findEqualPriorities(rows, 'huawei'), [ rows ]);

  const columns: ColumnsType<RoutePriorityRow> = [
    { title: t('路由来源'), dataIndex: 'source', render: (v: string) => <Text strong>{v}</Text> },
    { title: t('思科 AD'), dataIndex: 'ciscoAd', width: 120, align: 'right', render: (v: number | null) => (v === null ? <Tag>{t('不支持')}</Tag> : <Tag color="blue">{v}</Tag>) },
    { title: t('华为优先级'), dataIndex: 'huaweiPref', width: 130, align: 'right', render: (v: number | null) => (v === null ? <Tag>{t('不支持')}</Tag> : <Tag color="green">{v}</Tag>) },
    { title: t('说明'), dataIndex: 'note' },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message={t('路由优先级对比')}
        description={t('思科 AD 与华为优先级对比，可拖拽排序。')}
      />
      <Card
        size="small"
        title={t('提示: 数值越小越优先；拖动行可自定义排序。')}
        extra={<Space wrap>
          <Button size="small" onClick={() => setRows(sortRoutePriorities(rows, 'cisco'))}>{t('按思科 AD 排序')}</Button>
          <Button size="small" onClick={() => setRows(sortRoutePriorities(rows, 'huawei'))}>{t('按华为优先级排序')}</Button>
          <Button size="small" onClick={() => setRows(ROUTE_PRIORITIES)}>{t('恢复默认顺序')}</Button>
        </Space>}
      >
        <Table<RoutePriorityRow>
          size="small"
          rowKey="id"
          columns={columns}
          dataSource={rows}
          pagination={false}
          scroll={{ x: 700 }}
          onRow={(_, index) => ({
            draggable: true,
            style: { cursor: 'grab' },
            onDragStart: () => setDragIndex(index ?? null),
            onDragOver: (e) => e.preventDefault(),
            onDrop: () => {
              if (dragIndex !== null && index !== undefined) {
                setRows((prev) => moveRouteRow(prev, dragIndex, index));
              }
              setDragIndex(null);
            },
          })}
        />
      </Card>
      {equalCisco.length > 0 && (
        <Alert type="warning" showIcon message={`${t('等价优先级')} (Cisco AD): ${equalCisco.join(' / ')}`} />
      )}
      {equalHuawei.length > 0 && (
        <Alert type="warning" showIcon message={`${t('等价优先级')} (Huawei): ${equalHuawei.join(' / ')}`} />
      )}
    </Space>
  );
};

export default RoutePriority;
