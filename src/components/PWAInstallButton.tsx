import { useState } from 'react';
import { Smartphone, WifiOff, X } from 'lucide-react';
import type { BoardTheme } from '../types/chess';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  theme: BoardTheme;
}

export function PWAInstallButton({ theme }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        style={{
          backgroundColor: theme.surfaceMutedBg,
          border: `1px solid ${theme.borderColor}`,
          color: theme.textPrimary,
        }}
      >
        <Smartphone className="w-4 h-4 shrink-0" style={{ color: theme.accentSoftText }} />
        <span>Установить на телефон</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(20, 14, 10, 0.65)' }}
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Как установить приложение на телефон"
        >
          <div
            className="w-full max-w-sm rounded-2xl p-5 shadow-2xl"
            style={{
              backgroundColor: theme.surfaceBg,
              border: `1px solid ${theme.borderColor}`,
              color: theme.textPrimary,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-serif text-lg font-semibold">Установка на телефон</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Закрыть подсказку"
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ color: theme.textMuted }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm leading-relaxed list-decimal list-inside" style={{ color: theme.textSecondary }}>
                <li>Откройте эту страницу в браузере <strong>Safari</strong>.</li>
                <li>Нажмите кнопку <strong>Поделиться</strong> (квадрат со стрелкой вверх) внизу экрана.</li>
                <li>Выберите пункт <strong>На экран «Домой»</strong> и нажмите <strong>Добавить</strong>.</li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm leading-relaxed list-decimal list-inside" style={{ color: theme.textSecondary }}>
                <li>Откройте страницу в браузере <strong>Chrome</strong> или <strong>Яндекс Браузере</strong> на телефоне.</li>
                <li>Нажмите меню браузера (три точки в углу экрана).</li>
                <li>Выберите <strong>Установить приложение</strong> или <strong>Добавить на главный экран</strong>.</li>
              </ol>
            )}

            <p className="mt-3 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
              После установки иконка «Шахматы» появится на рабочем столе телефона, а приложение сможет открываться на весь экран и работать без интернета.
            </p>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: theme.accentBg,
                color: theme.accentText,
              }}
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
}

interface OfflineIndicatorProps {
  theme: BoardTheme;
}

export function OfflineIndicator({ theme }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-lg"
      style={{
        backgroundColor: theme.accentBg,
        color: theme.accentText,
      }}
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Автономный режим — приложение работает без интернета</span>
    </div>
  );
}
