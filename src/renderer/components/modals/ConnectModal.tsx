import { useState } from 'react';
import { useFileStore } from '../../store/useFileStore';
import { Modal, ModalContent } from '@heroui/react';
import { Server } from 'lucide-react';
import { NetworkConnection } from '../../types';

export function ConnectModal() {
  const { showConnectModal, setShowConnectModal, addNetworkConnection } = useFileStore();
  const [protocol, setProtocol] = useState<'ftp' | 'smb' | 'sftp'>('smb');
  const [hostPort, setHostPort] = useState(''); // Combined host:port
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [path, setPath] = useState('/');
  const [connectionName, setConnectionName] = useState('');

  const defaultPorts: Record<string, string> = {
    ftp: '21',
    smb: '445',
    sftp: '22',
  };

  // Parse host and port from combined input
  const parseHostPort = () => {
    const parts = hostPort.split(':');
    const host = parts[0] || '';
    const port = parts[1] || defaultPorts[protocol];
    return { host, port };
  };

  const handleConnect = async () => {
    const { host, port } = parseHostPort();
    if (!host) return;

    // Build connection URL for display
    const url = `${protocol}://${username ? `${username}@` : ''}${host}:${port}${path}`;
    
    console.log('Connecting to:', url);
    
    // Create network connection object
    const connection: NetworkConnection = {
      id: `conn-${Date.now()}`,
      name: connectionName || host,
      protocol,
      host,
      port,
      path,
    };
    
    // Save the connection
    await addNetworkConnection(connection);
    
    handleClose();
  };

  const resetForm = () => {
    setHostPort('');
    setUsername('');
    setPassword('');
    setPath('/');
    setConnectionName('');
  };

  const handleClose = () => {
    setShowConnectModal(false);
    resetForm();
  };

  const { host, port } = parseHostPort();

  return (
    <Modal
      isOpen={showConnectModal}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      portalContainer={document.body}
      hideCloseButton
      classNames={{
        wrapper: "modal-wrapper-fix",
        backdrop: "modal-backdrop-fix",
        base: "modal-base-fix modal-base-fix-md",
      }}
    >
      <ModalContent>
        {() => (
          <>
            <div className="modal-header-fix">
              <div className="modal-icon-wrapper">
                <Server size={40} className="text-blue-500 drop-shadow-sm" />
              </div>
              <h2 className="modal-title">连接到服务器</h2>
              <p className="modal-description">配置网络连接以访问远程文件系统。</p>
            </div>
            <div className="modal-body-fix space-y-4">
              <div className="modal-input-fix">
                <label>连接名称</label>
                <input
                  type="text"
                  placeholder="可选，用于在侧边栏显示"
                  value={connectionName}
                  onChange={(e) => setConnectionName(e.target.value)}
                />
              </div>

              <div className="modal-input-fix">
                <label>协议</label>
                <select
                  value={protocol}
                  onChange={(e) => setProtocol(e.target.value as typeof protocol)}
                >
                  <option value="smb">SMB / CIFS</option>
                  <option value="ftp">FTP</option>
                  <option value="sftp">SFTP</option>
                </select>
              </div>

              <div className="modal-input-fix">
                <label>服务器地址</label>
                <input
                  type="text"
                  placeholder={`例如: 192.168.1.100:${defaultPorts[protocol]}`}
                  value={hostPort}
                  onChange={(e) => setHostPort(e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">格式: 地址:端口（端口可选，默认 {defaultPorts[protocol]}）</p>
              </div>

              <div className="modal-input-fix">
                <label>用户名</label>
                <input
                  type="text"
                  placeholder="可选"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div className="modal-input-fix">
                <label>密码</label>
                <input
                  type="password"
                  placeholder="可选"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="modal-input-fix">
                <label>路径</label>
                <input
                  type="text"
                  placeholder="/"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                />
              </div>

              <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
                <p className="font-medium mb-1 text-slate-700">连接地址预览:</p>
                <code className="text-blue-600 break-all font-mono">
                  {protocol}://{username ? `${username}@` : ''}{host || 'host'}:{port}{path}
                </code>
              </div>
            </div>
            <div className="modal-footer-fix">
              <button 
                className="modal-btn modal-btn-secondary"
                onClick={handleClose}
              >
                取消
              </button>
              <div className="modal-btn-divider" />
              <button 
                className="modal-btn modal-btn-primary"
                onClick={handleConnect}
                disabled={!host}
              >
                连接
              </button>
            </div>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
