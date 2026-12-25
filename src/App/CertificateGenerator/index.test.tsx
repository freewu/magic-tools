import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import CertificateGenerator from './index';

/** html-to-image / 保存文件 / 打印在 jsdom 下不可用, 全部 mock */
const mockToPng = jest.fn(async (_node: unknown, _opts?: unknown) => 'data:image/png;base64,CERT');
const mockSavePngFile = jest.fn(async (_name: string, _dataUrl: string) => true);
const mockPrintHtml = jest.fn((_body: string, _opts?: unknown) => true);
jest.mock('html-to-image', () => ({
  toPng: (node: unknown, opts?: unknown) => mockToPng(node, opts),
}));
jest.mock('../../lib/tauri', () => ({
  savePngFile: (name: string, dataUrl: string) => mockSavePngFile(name, dataUrl),
  openUrl: jest.fn(),
  isTauri: () => false,
}));
jest.mock('../../lib/print', () => ({
  printHtml: (body: string, opts?: unknown) => mockPrintHtml(body, opts),
}));

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

const flat = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, '');

const clickButton = (label: string) => {
  const btn = Array.from(document.querySelectorAll('button'))
    .find((b) => flat(b.textContent) === flat(label));
  expect(btn ? true : `按钮未找到: ${label}`).toBe(true);
  fireEvent.click(btn as HTMLButtonElement);
};

const clickOption = (text: string) => {
  const el = Array.from(document.querySelectorAll('.ant-segmented-item-label'))
    .find((e) => flat(e.textContent) === text);
  if (!el) throw new Error(`分段选项未找到: ${text}`);
  fireEvent.click(el);
};

const inputOf = (testId: string): HTMLInputElement =>
  screen.getByTestId(testId) as HTMLInputElement;

const preview = (): HTMLElement => screen.getByTestId('cert-preview');

describe('奖状生成器 页面', () => {
  test('默认渲染: 横向模板 + 示例内容 + 文字印章 + 操作按钮', () => {
    const { container } = render(<CertificateGenerator />);
    const p = preview();
    expect(p.dataset.orientation).toBe('horizontal');
    expect(p.dataset.template).toBe('heng-1');
    expect(within(p).getByTestId('cert-field-title')).toHaveTextContent('奖状');
    expect(within(p).getByTestId('cert-field-honor')).toHaveTextContent('三好学生');
    expect(within(p).getByTestId('cert-field-description')).toHaveTextContent('在 2025—2026 学年度第一学期表现优秀，被评为：');
    expect(within(p).getByTestId('cert-field-issuer')).toHaveTextContent('阳光小学教务处');
    expect(within(p).getByTestId('cert-recipient-wrap')).toHaveTextContent('同学：');
    expect(within(p).getByTestId('cert-seal')).toBeInTheDocument();
    // 左侧表单默认值
    expect(inputOf('input-title').value).toBe('奖状');
    expect(inputOf('input-honor').value).toBe('三好学生');
    expect(inputOf('input-issuer').value).toBe('阳光小学教务处');
    expect(inputOf('input-recipient').value).toBe('');
    // 横向 6 个模板缩略图
    for (let i = 1; i <= 6; i++) {
      expect(screen.getByTestId(`cert-template-heng-${i}`)).toBeInTheDocument();
    }
    expect(screen.queryByTestId('cert-template-shu-1')).toBeNull();
    expect(container.textContent).toContain('当前：横向模板 1');
    // 操作按钮
    expect(Array.from(container.querySelectorAll('button')).some((b) => flat(b.textContent) === '导出图片')).toBe(true);
    expect(Array.from(container.querySelectorAll('button')).some((b) => flat(b.textContent) === '打印')).toBe(true);
    // 隐藏的上传输入
    const fileInput = inputOf('input-seal-image');
    expect(fileInput.type).toBe('file');
    expect(fileInput.accept).toContain('image');
  });

  test('切换底图模板与横竖版式', () => {
    render(<CertificateGenerator />);
    fireEvent.click(screen.getByTestId('cert-template-heng-2'));
    expect(preview().dataset.template).toBe('heng-2');
    expect(screen.getByText('当前：横向模板 2')).toBeInTheDocument();

    clickOption('竖向');
    expect(preview().dataset.orientation).toBe('vertical');
    expect(preview().dataset.template).toBe('shu-1');
    expect(screen.getByText('当前：竖向模板 1')).toBeInTheDocument();
    expect(screen.getByTestId('cert-template-shu-6')).toBeInTheDocument();
    expect(screen.queryByTestId('cert-template-heng-1')).toBeNull();

    fireEvent.click(screen.getByTestId('cert-template-shu-3'));
    expect(preview().dataset.template).toBe('shu-3');

    clickOption('横向');
    expect(preview().dataset.orientation).toBe('horizontal');
    expect(preview().dataset.template).toBe('heng-1');
  });

  test('左侧表单修改实时同步到预览', () => {
    render(<CertificateGenerator />);
    fireEvent.change(inputOf('input-title'), { target: { value: '荣誉证书' } });
    fireEvent.change(inputOf('input-recipient'), { target: { value: '张三' } });
    fireEvent.change(inputOf('input-honor'), { target: { value: '优秀学生' } });
    fireEvent.change(inputOf('input-description'), { target: { value: '表现优异。' } });
    fireEvent.change(inputOf('input-issuer'), { target: { value: '阳光小学' } });
    fireEvent.change(inputOf('input-date'), { target: { value: '2026年09月11日' } });

    const p = preview();
    expect(within(p).getByTestId('cert-field-title')).toHaveTextContent('荣誉证书');
    expect(within(p).getByTestId('cert-recipient-wrap')).toHaveTextContent('张三同学：');
    expect(within(p).getByTestId('cert-field-honor')).toHaveTextContent('优秀学生');
    expect(within(p).getByTestId('cert-field-description')).toHaveTextContent('表现优异。');
    expect(within(p).getByTestId('cert-field-issuer')).toHaveTextContent('阳光小学');
    expect(within(p).getByTestId('cert-field-date')).toHaveTextContent('2026年09月11日');
  });

  test('点击预览文字可编辑, 与左侧表单双向同步, 点击空白退出', () => {
    render(<CertificateGenerator />);
    // 荣誉名称
    fireEvent.click(screen.getByTestId('cert-field-honor'));
    const honorInput = screen.getByTestId('cert-field-input-honor') as HTMLInputElement;
    expect(honorInput.value).toBe('三好学生');
    fireEvent.change(honorInput, { target: { value: '十佳少年' } });
    expect(inputOf('input-honor').value).toBe('十佳少年');
    fireEvent.blur(honorInput);
    expect(screen.queryByTestId('cert-field-input-honor')).toBeNull();
    expect(screen.getByTestId('cert-field-honor')).toHaveTextContent('十佳少年');

    // 获奖者 (输入框只编辑姓名, 后缀「同学：」保留在预览里)
    fireEvent.click(screen.getByTestId('cert-recipient-wrap'));
    const recInput = screen.getByTestId('cert-field-input-recipient') as HTMLInputElement;
    fireEvent.change(recInput, { target: { value: '李四' } });
    expect(inputOf('input-recipient').value).toBe('李四');
    expect((screen.getByTestId('cert-field-input-recipient') as HTMLInputElement).value).toBe('李四');
    fireEvent.click(preview());
    expect(screen.queryByTestId('cert-field-input-recipient')).toBeNull();
    expect(screen.getByTestId('cert-recipient-wrap')).toHaveTextContent('李四同学：');
    expect(screen.getByTestId('cert-field-recipient')).toHaveTextContent('李四');

    // 标题 (Enter 退出编辑)
    fireEvent.click(screen.getByTestId('cert-field-title'));
    const titleInput = screen.getByTestId('cert-field-input-title') as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: '荣誉证书' } });
    fireEvent.keyDown(titleInput, { key: 'Enter' });
    expect(inputOf('input-title').value).toBe('荣誉证书');
    expect(screen.getByTestId('cert-field-title')).toHaveTextContent('荣誉证书');
  });

  test('印章开关与印章文字更新', () => {
    render(<CertificateGenerator />);
    expect(screen.getByTestId('cert-seal')).toBeInTheDocument();
    const sw = screen.getByRole('switch');
    fireEvent.click(sw);
    expect(screen.queryByTestId('cert-seal')).toBeNull();
    fireEvent.click(sw);
    expect(screen.getByTestId('cert-seal')).toBeInTheDocument();

    fireEvent.change(inputOf('input-sealText'), { target: { value: '阳光小学' } });
    const sealText = flat(screen.getByTestId('cert-seal').textContent);
    expect(sealText).toContain('阳');
    expect(sealText).toContain('学');
  });

  test('支持上传自定义底图, 可切回内置模板并清除', async () => {
    render(<CertificateGenerator />);
    const input = screen.getByTestId('input-bg-image') as HTMLInputElement;
    const file = new File(['fake-bg'], 'bg.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    fireEvent.change(input);
    await waitFor(() => expect(screen.getByTestId('cert-template-custom')).toBeInTheDocument());
    await waitFor(() => expect(preview().dataset.template).toBe('custom'));
    expect(screen.getByTestId('cert-bg-image')).toBeInTheDocument();
    expect(screen.getByText('当前：自定义底图')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('cert-template-heng-2'));
    expect(preview().dataset.template).toBe('heng-2');
    expect(screen.queryByTestId('cert-bg-image')).toBeNull();

    fireEvent.click(screen.getByTestId('cert-template-custom'));
    expect(preview().dataset.template).toBe('custom');
    expect(screen.getByTestId('cert-bg-image')).toBeInTheDocument();

    clickButton('清除');
    expect(screen.queryByTestId('cert-template-custom')).toBeNull();
    expect(screen.queryByTestId('cert-bg-image')).toBeNull();
    expect(preview().dataset.template).toBe('heng-2');
  });

  test('上传印章按钮触发文件选择', () => {
    render(<CertificateGenerator />);
    const fileInput = inputOf('input-seal-image');
    const clickSpy = jest.spyOn(fileInput, 'click').mockImplementation(() => {});
    clickButton('上传印章');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });

  test('导出图片: 以 2 倍像素渲染预览节点并按姓名命名保存', async () => {
    render(<CertificateGenerator />);
    fireEvent.change(inputOf('input-recipient'), { target: { value: '张三' } });
    clickButton('导出图片');
    await waitFor(() => expect(mockSavePngFile).toHaveBeenCalledWith('奖状-张三.png', 'data:image/png;base64,CERT'));
    expect(mockToPng).toHaveBeenCalledTimes(1);
    expect(mockToPng.mock.calls[0][0]).toBe(preview());
    expect(mockToPng.mock.calls[0][1]).toMatchObject({ pixelRatio: 2 });
  });

  test('打印: 横向导出后调用 printHtml, 版式为 A4 横向', async () => {
    render(<CertificateGenerator />);
    clickButton('打印');
    await waitFor(() => expect(mockPrintHtml).toHaveBeenCalledTimes(1));
    const [body, opts] = mockPrintHtml.mock.calls[0] as [string, { title?: string; css?: string }];
    expect(body).toContain('<img src="data:image/png;base64,CERT"');
    expect(opts.css).toContain('size: A4 landscape');
    expect(opts.css).toContain('width: 297mm');
    expect(opts.title).toBe('奖状-奖状');
  });

  test('竖向模板打印使用 A4 纵向版式', async () => {
    render(<CertificateGenerator />);
    clickOption('竖向');
    clickButton('打印');
    await waitFor(() => expect(mockPrintHtml).toHaveBeenCalledTimes(1));
    const [, opts] = mockPrintHtml.mock.calls[0] as [string, { css?: string }];
    expect(opts.css).toContain('size: A4 portrait');
    expect(opts.css).toContain('width: 210mm');
  });
});
