import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import SSHKeyGen from './index';
import { generateSshKey } from './lib';

jest.mock('../../lib', () => ({
  ...(jest.requireActual('../../lib') as Record<string, unknown>),
  copyTextToClipboard: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../lib/tauri', () => ({
  saveTextFile: jest.fn().mockResolvedValue(true),
}));

jest.mock('./lib', () => ({
  ...(jest.requireActual('./lib') as Record<string, unknown>),
  sshCryptoAvailable: jest.fn().mockReturnValue(true),
  generateSshKey: jest.fn().mockResolvedValue({
    kind: 'ed25519',
    bits: 256,
    keyType: 'ssh-ed25519',
    publicKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5 me@host',
    privateKey: '-----BEGIN OPENSSH PRIVATE KEY-----\nabc\n-----END OPENSSH PRIVATE KEY-----\n',
    fingerprint: 'SHA256:abcdef',
    comment: 'me@host',
  }),
}));

afterEach(() => cleanup());

describe('SSHKeyGen 页面', () => {
  test('渲染算法选择与生成按钮', () => {
    const { container, getByText } = render(<SSHKeyGen />);
    expect(getByText('生成密钥对')).toBeInTheDocument();
    expect(container.textContent).toContain('Ed25519');
    expect(container.querySelectorAll('textarea').length).toBe(0);
  });

  test('点击生成后展示公钥、私钥与指纹', async () => {
    const { container, getByText } = render(<SSHKeyGen />);
    fireEvent.click(getByText('生成密钥对'));
    await waitFor(() => expect((generateSshKey as jest.Mock)).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(container.querySelectorAll('textarea').length).toBe(2));
    const values = Array.from(container.querySelectorAll('textarea')).map((a) => (a as HTMLTextAreaElement).value);
    expect(values[0]).toContain('ssh-ed25519');
    expect(values[1]).toContain('BEGIN OPENSSH PRIVATE KEY');
    expect(container.textContent).toContain('SHA256:abcdef');
  });
});
