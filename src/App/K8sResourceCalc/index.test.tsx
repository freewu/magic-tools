import '@testing-library/jest-dom';
import { cleanup, fireEvent, render } from '@testing-library/react';
import K8sResourceCalc from './index';

afterEach(() => cleanup());

const norm = (s: string) => s.replace(/\s+/g, '');

describe('K8sResourceCalc 页面', () => {
  test('渲染默认估算结果与 YAML', () => {
    const { container } = render(<K8sResourceCalc />);
    const text = norm(container.textContent ?? '');
    expect(text).toContain('K8s节点与Pod资源规划计算器');
    expect(text).toContain('27');
    expect(text).toContain('81');
    expect(text).toContain('13.9');
    expect(text).toContain('50.2');
    expect(text).toContain('36%');
    expect(text).toContain('19.9%');
    expect(text).toContain('Burstable');
    expect(text).toContain('Pod资源声明示例');
    const area = container.querySelector('textarea');
    expect(area?.value).toContain('replicas: 30');
    expect(area?.value).toContain('cpu: "500m"');
  });

  test('切换场景预设更新结果', () => {
    const { container, getByText } = render(<K8sResourceCalc />);
    fireEvent.click(getByText('6 节点 32C/128G 生产集群'));
    const text = norm(container.textContent ?? '');
    expect(text).toContain('60');
    const area = container.querySelector('textarea');
    expect(area?.value).toContain('replicas: 60');
    expect(area?.value).toContain('cpu: "1"');
  });

  test('预设微服务配置渲染正常', () => {
    const { container, getByText } = render(<K8sResourceCalc />);
    fireEvent.click(getByText('3 节点 8C/32G 微服务'));
    const area = container.querySelector('textarea');
    expect(area?.value).toContain('replicas: 50');
    expect(area?.value).toContain('cpu: "250m"');
    expect(area?.value).toContain('memory: "0.5Gi"');
  });
});
