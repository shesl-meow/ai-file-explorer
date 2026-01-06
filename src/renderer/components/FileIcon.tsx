import { FileItem } from '../types';
import {
  Folder,
  File,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileCode,
  FileArchive,
  FileSpreadsheet,
  Presentation,
  FileJson,
  FileType,
  Link,
} from 'lucide-react';

// File type colors (matching tailwind config filetype colors)
const FILE_TYPE_COLORS = {
  folder: '#64B5F6',
  symlink: '#90CAF9',
  image: '#66BB6A',
  video: '#EF5350',
  audio: '#AB47BC',
  code: '#42A5F5',
  document: '#FF7043',
  spreadsheet: '#66BB6A',
  presentation: '#FFA726',
  archive: '#8D6E63',
  config: '#78909C',
  unknown: '#9E9E9E',
};

interface FileIconProps {
  file: FileItem;
  size?: number;
}

export function FileIcon({ file, size = 24 }: FileIconProps) {
  const getIconColor = () => {
    if (file.isDirectory) return FILE_TYPE_COLORS.folder;
    if (file.isSymlink) return FILE_TYPE_COLORS.symlink;
    
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    
    // Images
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'ico', 'bmp', 'tiff'].includes(ext)) {
      return FILE_TYPE_COLORS.image;
    }
    
    // Videos
    if (['mp4', 'mov', 'avi', 'mkv', 'wmv', 'flv', 'webm'].includes(ext)) {
      return FILE_TYPE_COLORS.video;
    }
    
    // Audio
    if (['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma'].includes(ext)) {
      return FILE_TYPE_COLORS.audio;
    }
    
    // Code
    if (['js', 'ts', 'jsx', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'c', 'cpp', 'h', 'swift', 'kt'].includes(ext)) {
      return FILE_TYPE_COLORS.code;
    }
    
    // Documents
    if (['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt'].includes(ext)) {
      return FILE_TYPE_COLORS.document;
    }
    
    // Spreadsheets
    if (['xls', 'xlsx', 'csv', 'ods'].includes(ext)) {
      return FILE_TYPE_COLORS.spreadsheet;
    }
    
    // Presentations
    if (['ppt', 'pptx', 'odp', 'key'].includes(ext)) {
      return FILE_TYPE_COLORS.presentation;
    }
    
    // Archives
    if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'].includes(ext)) {
      return FILE_TYPE_COLORS.archive;
    }
    
    // Config/Data
    if (['json', 'xml', 'yaml', 'yml', 'toml', 'ini', 'conf'].includes(ext)) {
      return FILE_TYPE_COLORS.config;
    }
    
    return FILE_TYPE_COLORS.unknown;
  };

  const getIcon = () => {
    if (file.isSymlink) {
      return <Link size={size} color={getIconColor()} />;
    }
    
    if (file.isDirectory) {
      return <Folder size={size} color={getIconColor()} fill={getIconColor()} fillOpacity={0.2} />;
    }
    
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const color = getIconColor();
    
    // Images
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'ico', 'bmp', 'tiff'].includes(ext)) {
      return <FileImage size={size} color={color} />;
    }
    
    // Videos
    if (['mp4', 'mov', 'avi', 'mkv', 'wmv', 'flv', 'webm'].includes(ext)) {
      return <FileVideo size={size} color={color} />;
    }
    
    // Audio
    if (['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma'].includes(ext)) {
      return <FileAudio size={size} color={color} />;
    }
    
    // Code files
    if (['js', 'ts', 'jsx', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'c', 'cpp', 'h', 'swift', 'kt', 'php', 'vue', 'svelte'].includes(ext)) {
      return <FileCode size={size} color={color} />;
    }
    
    // Documents
    if (['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'md'].includes(ext)) {
      return <FileText size={size} color={color} />;
    }
    
    // Spreadsheets
    if (['xls', 'xlsx', 'csv', 'ods'].includes(ext)) {
      return <FileSpreadsheet size={size} color={color} />;
    }
    
    // Presentations
    if (['ppt', 'pptx', 'odp', 'key'].includes(ext)) {
      return <Presentation size={size} color={color} />;
    }
    
    // Archives
    if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'].includes(ext)) {
      return <FileArchive size={size} color={color} />;
    }
    
    // JSON
    if (ext === 'json') {
      return <FileJson size={size} color={color} />;
    }
    
    // Config files
    if (['xml', 'yaml', 'yml', 'toml', 'ini', 'conf', 'env'].includes(ext)) {
      return <FileType size={size} color={color} />;
    }
    
    return <File size={size} color={color} />;
  };

  return <div className="flex items-center justify-center">{getIcon()}</div>;
}
