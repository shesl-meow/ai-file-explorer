import { useState } from 'react';
import { useFileStore } from '../../store/useFileStore';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Select,
  SelectItem,
} from '@heroui/react';
import { Server } from 'lucide-react';
import { NetworkConnection } from '../../types';

export function ConnectModal() {
  const { showConnectModal, setShowConnectModal, addNetworkConnection } = useFileStore();
  const [protocol, setProtocol] = useState<'ftp' | 'smb' | 'sftp'>('smb');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [path, setPath] = useState('/');
  const [connectionName, setConnectionName] = useState('');

  const defaultPorts: Record<string, string> = {
    ftp: '21',
    smb: '445',
    sftp: '22',
  };

  const handleConnect = async () => {
    if (!host) return;

    // Build connection URL for display
    const portStr = port || defaultPorts[protocol];
    const url = `${protocol}://${username ? `${username}@` : ''}${host}:${portStr}${path}`;
    
    console.log('Connecting to:', url);
    
    // Create network connection object
    const connection: NetworkConnection = {
      id: `conn-${Date.now()}`,
      name: connectionName || `${host}`,
      protocol,
      host,
      port: portStr,
      path,
    };
    
    // Save the connection
    await addNetworkConnection(connection);
    
    // TODO: Implement actual connection logic here
    // For now, just save the connection to sidebar
    
    handleClose();
  };

  const resetForm = () => {
    setHost('');
    setPort('');
    setUsername('');
    setPassword('');
    setPath('/');
    setConnectionName('');
  };

  const handleClose = () => {
    setShowConnectModal(false);
    resetForm();
  };

  return (
    <Modal
      isOpen={showConnectModal}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      size="md"
    >
      <ModalContent>
        {() => (
          <>
            <ModalHeader className="flex items-center gap-2">
              <Server size={20} className="text-primary" />
              连接到服务器
            </ModalHeader>
            <ModalBody className="gap-4">
              <Input
                label="连接名称"
                placeholder="可选，用于在侧边栏显示"
                value={connectionName}
                onChange={(e) => setConnectionName(e.target.value)}
              />

              <Select
                label="协议"
                selectedKeys={[protocol]}
                onChange={(e) => setProtocol(e.target.value as typeof protocol)}
              >
                <SelectItem key="smb">SMB / CIFS</SelectItem>
                <SelectItem key="ftp">FTP</SelectItem>
                <SelectItem key="sftp">SFTP</SelectItem>
              </Select>

              <div className="flex gap-3">
                <Input
                  label="服务器地址"
                  placeholder="例如: 192.168.1.100"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  className="flex-1"
                />
                <Input
                  label="端口"
                  placeholder={defaultPorts[protocol]}
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  className="w-24"
                />
              </div>

              <Input
                label="用户名"
                placeholder="可选"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />

              <Input
                label="密码"
                type="password"
                placeholder="可选"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <Input
                label="路径"
                placeholder="/"
                value={path}
                onChange={(e) => setPath(e.target.value)}
              />

              <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
                <p className="font-medium mb-1">连接地址预览:</p>
                <code className="text-primary break-all">
                  {protocol}://{username ? `${username}@` : ''}{host || 'host'}
                  :{port || defaultPorts[protocol]}{path}
                </code>
              </div>
            </ModalBody>
            <ModalFooter>
              <Button variant="flat" onPress={handleClose}>
                取消
              </Button>
              <Button 
                color="primary" 
                onPress={handleConnect}
                isDisabled={!host}
              >
                连接
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
