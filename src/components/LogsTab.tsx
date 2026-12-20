import React, { useEffect, useRef, useState } from 'react';
import { Terminal, Trash2, Copy, Check } from 'lucide-react';
import { LogEntry } from '../types';

interface Props {
  logs: LogEntry[];
  onClear: () => void;
}

export const LogsTab: React.FC<Props> = ({ logs, onClear }) => {
  const [filter, setFilter] = useState<'all' | 'info' | 'warn' | 'error'>('all');
  const [copied, setCopied] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const visible = logs.filter((l) => filter === 'all' || l.level === filter);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visible.length]);

  const handleCopy = () => {
    const txt = visible.map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`).join('\n');
    navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          {(['all', 'info', 'warn', 'error'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setFilter(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filter === lvl
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'bg-[#141417] text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              {lvl === 'all' ? 'Все' : lvl.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-[#18181b] hover:bg-[#222226] border border-zinc-800 text-zinc-200 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Скопировано' : 'Копировать'}
          </button>
          <button
            onClick={onClear}
            className="px-3 py-1.5 rounded-lg bg-red-950/40 hover:bg-red-950/70 border border-red-900/50 text-red-300 text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Очистить
          </button>
        </div>
      </div>

      <div className="flex-1 rounded-xl bg-[#09090b] border border-zinc-800/90 p-3.5 overflow-y-auto font-mono text-[11px] space-y-1">
        {visible.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-600">
            <Terminal className="w-8 h-8 mb-2" />
            <span>Логов пока нет. Подключись к серверу, чтобы увидеть работу ядра sing-box.</span>
          </div>
        ) : (
          visible.map((l) => (
            <div key={l.id} className="leading-relaxed break-all">
              <span className="text-zinc-600 mr-2">[{l.timestamp}]</span>
              <span
                className={
                  l.level === 'error'
                    ? 'text-red-400'
                    : l.level === 'warn'
                    ? 'text-amber-300'
                    : 'text-zinc-300'
                }
              >
                {l.message}
              </span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
