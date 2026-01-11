import { forwardRef } from 'react';
import { ThumbsUp, ThumbsDown, Minus } from 'lucide-react';
import { motion } from 'framer-motion';
import { IntentAnnotation } from '../types';

interface AnnotationCardProps {
  annotation: IntentAnnotation;
  onLabelChange: (id: string, label: number | null) => void;
}

export const AnnotationCard = forwardRef<HTMLDivElement, AnnotationCardProps>(
  ({ annotation, onLabelChange }, ref) => {
    const { id, intent_text, label } = annotation;

    const handlePositive = () => {
      // 如果已经是正例，则取消标注
      onLabelChange(id, label === 1 ? null : 1);
    };

    const handleNegative = () => {
      // 如果已经是负例，则取消标注
      onLabelChange(id, label === 0 ? null : 0);
    };

    // 根据标注状态获取卡片样式
    const getCardClassName = () => {
      const baseClass = "bg-white rounded-xl p-4 shadow-sm border transition-all duration-200";
      if (label === 1) {
        return `${baseClass} border-green-300 bg-green-50/50`;
      } else if (label === 0) {
        return `${baseClass} border-red-300 bg-red-50/50`;
      }
      return `${baseClass} border-finder-border hover:border-gray-300`;
    };

    // 获取状态标签
    const getStatusLabel = () => {
      if (label === 1) {
        return (
          <span className="text-xs text-green-600 flex items-center gap-1">
            <ThumbsUp size={12} />
            正例
          </span>
        );
      } else if (label === 0) {
        return (
          <span className="text-xs text-red-600 flex items-center gap-1">
            <ThumbsDown size={12} />
            负例
          </span>
        );
      }
      return (
        <span className="text-xs text-gray-400 flex items-center gap-1">
          <Minus size={12} />
          未标注
        </span>
      );
    };

    return (
      <motion.div
        ref={ref}
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className={getCardClassName()}
      >
        {/* 意图内容 */}
        <p className="text-sm text-gray-700 leading-relaxed mb-3 font-medium">
          {intent_text}
        </p>

        {/* 标注按钮和状态 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePositive}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                label === 1
                  ? 'bg-green-500 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-600'
              }`}
            >
              <ThumbsUp size={12} />
              是
            </button>
            <button
              onClick={handleNegative}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                label === 0
                  ? 'bg-red-500 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600'
              }`}
            >
              <ThumbsDown size={12} />
              不是
            </button>
          </div>
          {getStatusLabel()}
        </div>
      </motion.div>
    );
  }
);

AnnotationCard.displayName = 'AnnotationCard';

