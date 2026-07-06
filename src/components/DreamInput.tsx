'use client';

import { useState, useRef, useEffect } from 'react';

export default function DreamInput({ onSubmit, isLoading }: {
  onSubmit: (text: string) => void;
  isLoading: boolean;
}) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 自动调整高度
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  }, [text]);

  const handleSubmit = () => {
    if (text.trim().length >= 5 && !isLoading) {
      onSubmit(text.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 500))}
        onKeyDown={handleKeyDown}
        placeholder="请输入梦境描述，越详细越好..."
        disabled={isLoading}
        className="w-full p-4 rounded-xl border-2 border-amber-200 bg-white/70 backdrop-blur
          text-gray-800 text-base leading-relaxed resize-none
          focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100
          placeholder:text-gray-400 disabled:opacity-50 disabled:cursor-not-allowed
          transition-all duration-200"
        rows={4}
      />
      <div className="flex items-center justify-between mt-3">
        <span className={`text-sm ${text.length > 450 ? 'text-red-400' : 'text-gray-400'}`}>
          {text.length}/500
        </span>
        <button
          onClick={handleSubmit}
          disabled={text.trim().length < 5 || isLoading}
          className="px-8 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500
            text-white font-medium shadow-md hover:shadow-lg
            hover:from-amber-600 hover:to-orange-600
            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-md
            active:scale-95 transition-all duration-200"
        >
          {isLoading ? '解梦中...' : '开始解梦'}
        </button>
      </div>
    </div>
  );
}
