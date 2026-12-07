import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Check, Copy, Download, FileText, Upload } from 'lucide-react';
import type { BoardTheme, ParsedEntry } from '../types/chess';
import { CHESS_PRESETS } from '../data/presets';
import { triggerTextDownload } from '../utils/chessParser';

interface FileLoaderPanelProps {
  theme: BoardTheme;
  currentFen: string;
  currentPgn: string;
  loadedEntries: ParsedEntry[];
  activeEntryId: string | null;
  errorMessage: string | null;
  statusMessage: string | null;
  onImportText: (text: string, sourceName?: string) => void;
  onSelectEntry: (entry: ParsedEntry) => void;
}

export function FileLoaderPanel({
  theme,
  currentFen,
  currentPgn,
  loadedEntries,
  activeEntryId,
  errorMessage,
  statusMessage,
  onImportText,
  onSelectEntry,
}: FileLoaderPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pasteValue, setPasteValue] = useState('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [copiedType, setCopiedType] = useState<'fen' | 'pgn' | null>(null);

  const readUploadedFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onImportText(content, file.name);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readUploadedFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readUploadedFile(file);
    }
  };

  const handleCopy = async (kind: 'fen' | 'pgn') => {
    const value = kind === 'fen' ? currentFen : currentPgn;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // Fallback ignored gracefully
    }
  };

  return (
    <div className="space-y-5">
      {/* File Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDrop}
        className="rounded-xl p-4 text-center transition-colors duration-150"
        style={{
          backgroundColor: isDraggingFile ? theme.accentSoftBg : theme.surfaceMutedBg,
          border: `1.5px dashed ${isDraggingFile ? theme.accentBg : theme.borderColor}`,
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".fen,.pgn,.epd,.txt,text/plain"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Выбрать файл FEN или PGN"
        />
        <Upload
          className="w-6 h-6 mx-auto mb-2"
          style={{ color: isDraggingFile ? theme.accentBg : theme.textMuted }}
        />
        <p className="text-sm font-semibold" style={{ color: theme.textPrimary }}>
          Загрузите файл позиции или партии
        </p>
        <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>
          Стандартные форматы: FEN, PGN, EPD или TXT
        </p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-3 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-opacity duration-150 hover:opacity-90 cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: theme.accentBg,
            color: theme.accentText,
          }}
        >
          <FileText className="w-3.5 h-3.5" />
          Выбрать файл с устройства
        </button>
      </div>

      {/* Feedback Messages */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg px-3.5 py-2.5 text-xs leading-relaxed"
          style={{
            backgroundColor: theme.isDark ? 'rgba(185, 42, 42, 0.2)' : '#FDECEC',
            border: `1px solid ${theme.isDark ? 'rgba(220, 76, 70, 0.45)' : '#F2B8B5'}`,
            color: theme.isDark ? '#FCA5A5' : '#8C1D18',
          }}
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && !errorMessage && (
        <div
          className="rounded-lg px-3.5 py-2.5 text-xs leading-relaxed"
          style={{
            backgroundColor: theme.accentSoftBg,
            color: theme.accentSoftText,
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* Multi-entry selector when uploaded file has multiple games or positions */}
      {loadedEntries.length > 1 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
            Найдено в файле ({loadedEntries.length})
          </p>
          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
            {loadedEntries.map((entry, idx) => {
              const active = entry.id === activeEntryId;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="w-full text-left px-3 py-2 rounded-lg transition-colors duration-150 cursor-pointer"
                  style={{
                    backgroundColor: active ? theme.accentSoftBg : theme.surfaceMutedBg,
                    border: `1px solid ${active ? theme.accentBg : theme.borderColor}`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold truncate"
                      style={{ color: active ? theme.accentSoftText : theme.textPrimary }}
                    >
                      {idx + 1}. {entry.title}
                    </span>
                    <span className="text-[11px] font-mono shrink-0" style={{ color: theme.textMuted }}>
                      {entry.format}
                    </span>
                  </div>
                  {entry.subtitle && (
                    <p className="text-[11px] truncate mt-0.5" style={{ color: theme.textMuted }}>
                      {entry.subtitle}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Paste FEN or PGN directly */}
      <div className="space-y-2">
        <label
          htmlFor="notation-paste-input"
          className="block text-xs font-semibold"
          style={{ color: theme.textSecondary }}
        >
          Или вставьте запись FEN / PGN текстом
        </label>
        <textarea
          id="notation-paste-input"
          rows={3}
          value={pasteValue}
          onChange={(e) => setPasteValue(e.target.value)}
          placeholder="Например: r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3"
          className="w-full rounded-lg px-3 py-2 font-mono text-xs resize-none focus:outline-none"
          style={{
            backgroundColor: theme.surfaceMutedBg,
            border: `1px solid ${theme.borderColor}`,
            color: theme.textPrimary,
          }}
        />
        <div className="flex items-center justify-end gap-2">
          {pasteValue.trim() && (
            <button
              type="button"
              onClick={() => setPasteValue('')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              style={{ color: theme.textMuted }}
            >
              Очистить
            </button>
          )}
          <button
            type="button"
            disabled={!pasteValue.trim()}
            onClick={() => {
              onImportText(pasteValue, 'Вставленная запись');
            }}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-opacity duration-150 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            style={{
              backgroundColor: theme.accentBg,
              color: theme.accentText,
            }}
          >
            Применить запись
          </button>
        </div>
      </div>

      {/* Export / Save current position or game */}
      <div
        className="pt-4 space-y-2.5"
        style={{ borderTop: `1px solid ${theme.borderColor}` }}
      >
        <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Сохранить текущую позицию
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleCopy('fen')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: theme.surfaceMutedBg,
              border: `1px solid ${theme.borderColor}`,
              color: theme.textPrimary,
            }}
          >
            {copiedType === 'fen' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedType === 'fen' ? 'Скопировано' : 'Копировать FEN'}
          </button>
          <button
            type="button"
            onClick={() => triggerTextDownload('chess_position.fen', `${currentFen}\n`)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: theme.surfaceMutedBg,
              border: `1px solid ${theme.borderColor}`,
              color: theme.textPrimary,
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Скачать .fen
          </button>
          <button
            type="button"
            onClick={() => handleCopy('pgn')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: theme.surfaceMutedBg,
              border: `1px solid ${theme.borderColor}`,
              color: theme.textPrimary,
            }}
          >
            {copiedType === 'pgn' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedType === 'pgn' ? 'Скопировано' : 'Копировать PGN'}
          </button>
          <button
            type="button"
            onClick={() => triggerTextDownload('chess_game.pgn', `${currentPgn}\n`)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: theme.surfaceMutedBg,
              border: `1px solid ${theme.borderColor}`,
              color: theme.textPrimary,
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Скачать .pgn
          </button>
        </div>
      </div>

      {/* Ready-to-load family & classic examples */}
      <div
        className="pt-4 space-y-2.5"
        style={{ borderTop: `1px solid ${theme.borderColor}` }}
      >
        <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
          Готовые примеры для разбора
        </p>
        <div className="space-y-1.5">
          {CHESS_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 transition-colors"
              style={{
                backgroundColor: theme.surfaceMutedBg,
                border: `1px solid ${theme.borderColor}`,
              }}
            >
              <button
                type="button"
                onClick={() => onImportText(preset.content, preset.name)}
                className="flex-1 text-left min-w-0 cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold truncate" style={{ color: theme.textPrimary }}>
                    {preset.name}
                  </span>
                  <span aria-hidden="true" style={{ color: theme.textMuted }}>
                    ·
                  </span>
                  <span className="text-[11px] shrink-0" style={{ color: theme.textMuted }}>
                    {preset.category}
                  </span>
                </div>
                <p className="text-[11px] truncate mt-0.5" style={{ color: theme.textSecondary }}>
                  {preset.description}
                </p>
              </button>
              <button
                type="button"
                onClick={() => triggerTextDownload(preset.filename, preset.content)}
                title={`Скачать пример (${preset.filename})`}
                aria-label={`Скачать файл ${preset.filename}`}
                className="p-2 rounded-md shrink-0 transition-opacity hover:opacity-80 cursor-pointer"
                style={{ color: theme.textMuted }}
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
