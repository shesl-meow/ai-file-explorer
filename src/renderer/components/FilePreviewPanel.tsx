import { FileItem } from '../types';
import { FileIcon } from './FileIcon';
import { FileText, Calendar, HardDrive } from 'lucide-react';
import { formatFileSize, formatFullDateTime } from '../utils/format';

interface FilePreviewPanelProps {
  file: FileItem | null;
}

export function FilePreviewPanel({ file }: FilePreviewPanelProps) {
  if (!file) return null;

  return (
    <div className="preview-panel w-72 flex-shrink-0 flex flex-col border-l border-neutral-100 bg-white">
      <div className="flex-1 p-5 overflow-y-auto">
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 flex items-center justify-center mb-3">
            <FileIcon file={file} size={56} />
          </div>
          <h3 className="text-base font-medium text-center break-all leading-tight text-neutral-700">
            {file.name}
          </h3>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg">
            <FileText size={16} className="text-neutral-400 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-neutral-500">类型</div>
              <div className="text-sm text-neutral-600 truncate">
                {file.isDirectory ? '文件夹' :
                 file.name.split('.').pop()?.toUpperCase() || '文件'}
              </div>
            </div>
          </div>

          {!file.isDirectory && (
            <div className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg">
              <HardDrive size={16} className="text-neutral-400 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-neutral-500">大小</div>
                <div className="text-sm text-neutral-600">
                  {formatFileSize(file.size)}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg">
            <Calendar size={16} className="text-neutral-400 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-neutral-500">修改时间</div>
              <div className="text-sm text-neutral-600">
                {formatFullDateTime(file.modified)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-neutral-50 rounded-lg">
            <Calendar size={16} className="text-neutral-400 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-neutral-500">创建时间</div>
              <div className="text-sm text-neutral-600">
                {formatFullDateTime(file.created)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
