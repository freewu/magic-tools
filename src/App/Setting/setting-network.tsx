import { Form, Typography } from 'antd';
import { useLocale } from '../../hook/locale-context';
import { row } from './rows-lang';

// 设置 - 网络工具: 本分类工具均为即时计算, 暂无全局设置项
export const SettingNetwork = () => {
  const { locale } = useLocale();
  return (
    <Form labelCol={{ span: 5 }} wrapperCol={{ span: 18 }} layout="horizontal" style={{ maxWidth: 800 }}>
      <Typography.Text type="secondary">{row(locale, '网络工具均为即时计算, 暂无全局设置项')}</Typography.Text>
    </Form>
  );
};
