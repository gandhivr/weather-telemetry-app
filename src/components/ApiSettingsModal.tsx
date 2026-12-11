import { useState, type FormEvent } from 'react';
import type { ApiProvider } from '../types/weather';

interface ApiSettingsModalProps {
  isOpen: boolean;
  provider: ApiProvider;
  apiKey: string;
  onClose: () => void;
  onSave: (nextProvider: ApiProvider, nextKey: string) => void;
}

export function ApiSettingsModal({
  isOpen,
  provider,
  apiKey,
  onClose,
  onSave,
}: ApiSettingsModalProps) {
  const [draftProvider, setDraftProvider] = useState<ApiProvider>(provider);
  const [draftKey, setDraftKey] = useState<string>(apiKey);

  if (!isOpen) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSave(draftProvider, draftKey.trim());
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-settings-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">TELEMETRY SOURCE CONFIG</p>
            <h2 id="api-settings-title">Weather REST API Provider</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close API settings"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="provider-options">
            <label
              className={`provider-option ${draftProvider === 'open-meteo' ? 'selected' : ''}`}
            >
              <input
                type="radio"
                name="provider"
                value="open-meteo"
                checked={draftProvider === 'open-meteo'}
                onChange={() => setDraftProvider('open-meteo')}
              />
              <div>
                <strong>Open-Meteo Live REST API (Recommended)</strong>
                <span>Zero-config live global weather, WMO telemetry &amp; 5-day forecast.</span>
              </div>
            </label>

            <label
              className={`provider-option ${draftProvider === 'openweathermap' ? 'selected' : ''}`}
            >
              <input
                type="radio"
                name="provider"
                value="openweathermap"
                checked={draftProvider === 'openweathermap'}
                onChange={() => setDraftProvider('openweathermap')}
              />
              <div>
                <strong>OpenWeatherMap REST API</strong>
                <span>Uses your free OpenWeatherMap API key for /weather &amp; /forecast.</span>
              </div>
            </label>
          </div>

          {draftProvider === 'openweathermap' && (
            <div className="field-group">
              <label htmlFor="owm-api-key">OpenWeatherMap API Key</label>
              <input
                id="owm-api-key"
                type="password"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="Paste your OpenWeatherMap API key..."
                autoComplete="off"
              />
              <small>
                Stored locally in browser storage. Leave empty to test invalid-key error handling.
              </small>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Apply &amp; Refresh Telemetry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
