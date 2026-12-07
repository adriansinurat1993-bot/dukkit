import React, { useRef } from 'react';
import {
  Eraser,
  Grid2x2Check,
  Hand,
  Highlighter,
  ImagePlus,
  Minus,
  MousePointer2,
  PenTool,
  Type,
} from 'lucide-react';
import type { ToolType } from '../types/notebook';

interface ToolRailProps {
  activeTool: ToolType;
  onSelectTool: (tool: ToolType) => void;
  onUploadImage: (file: File) => void;
}

const TOOLS: Array<{
  id: ToolType;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'stamp', label: 'Stamp X / O / *', shortcut: 'S', icon: Grid2x2Check },
  { id: 'pen', label: 'Pen', shortcut: 'P', icon: PenTool },
  { id: 'highlighter', label: 'Highlighter', shortcut: 'H', icon: Highlighter },
  { id: 'line', label: 'Straight Line', shortcut: 'L', icon: Minus },
  { id: 'text', label: 'Add Text', shortcut: 'T', icon: Type },
  { id: 'image', label: 'Insert Image', shortcut: 'I', icon: ImagePlus },
  { id: 'select', label: 'Select & Move', shortcut: 'V', icon: MousePointer2 },
  { id: 'eraser', label: 'Eraser', shortcut: 'E', icon: Eraser },
  { id: 'pan', label: 'Pan Canvas', shortcut: 'M', icon: Hand },
];

export const ToolRail: React.FC<ToolRailProps> = ({
  activeTool,
  onSelectTool,
  onUploadImage,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleToolClick = (tool: ToolType) => {
    if (tool === 'image') {
      fileInputRef.current?.click();
      return;
    }
    onSelectTool(tool);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadImage(file);
      e.target.value = '';
    }
  };

  return (
    <aside
      aria-label="Drawing and grid tools"
      className="bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex lg:flex-col items-center justify-start lg:py-3 px-2 lg:px-1.5 gap-1 overflow-x-auto lg:overflow-y-auto shrink-0 z-10"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload image to canvas"
      />
      {TOOLS.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;
        return (
          <button
            key={tool.id}
            type="button"
            onClick={() => handleToolClick(tool.id)}
            aria-label={tool.label}
            aria-pressed={isActive}
            title={`${tool.label} (${tool.shortcut})`}
            className={`group relative flex flex-col items-center justify-center w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-xl shrink-0 transition-all cursor-pointer ${
              isActive
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon className="w-[18px] h-[18px]" />
            <span
              className={`text-[10px] leading-none mt-1 font-medium whitespace-nowrap ${
                isActive ? 'text-indigo-50' : 'text-slate-500'
              }`}
            >
              {tool.id === 'stamp'
                ? 'X-O'
                : tool.id === 'highlighter'
                ? 'Mark'
                : tool.id === 'select'
                ? 'Move'
                : tool.id.charAt(0).toUpperCase() + tool.id.slice(1)}
            </span>
          </button>
        );
      })}
    </aside>
  );
};
