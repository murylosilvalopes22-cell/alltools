import React, { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Copy, Check, QrCode, Smartphone, Truck, Link2, X } from 'lucide-react';
import './QRGenerator.css';

const STOR_GARCOM_VERSIONS = [
  { version: '4.16.0.0', url: 'https://storsistemas.com.br/aplicativos/storpedidos/StorGarcom(4.16.0.0)-release.apk' },
  { version: '4.14.0.0', url: 'https://storsistemas.com.br/aplicativos/storpedidos/StorGarcom(4.14.0.0)-release.apk' },
  { version: '4.13.1.0', url: 'https://nas.storsistemas.com.br/public/api/resources/download?hash=Zp3PQq5Io_xU5zBvGvuJAw' },
  { version: '4.13.0.0', url: 'https://storsistemas.com.br/aplicativos/storpedidos/StorGarcom(4.13.0.0)-release.apk' },
  ...['4.12.0.0', '4.11.0.0', '4.10.0.0', '4.9.0.0', '4.8.0.0', '4.7.0.0', '4.5.0.0', '4.3.0.2', '4.3.0.1'].map(v => ({
    version: v,
    url: `https://storsistemas.com.br/aplicativos/storpedidos/StorGarcom(${v})-release.apk`
  }))
];

const STOR_ENTREGADOR_VERSIONS = [
  { version: '4.16.0.0', url: 'https://storsistemas.com.br/aplicativos/storentregador/StorEntregador(4.16.0.0)-release.apk' },
  { version: '4.14.0.0', url: 'https://storsistemas.com.br/aplicativos/storentregador/StorEntregador(4.14.0.0)-release.apk' },
  { version: '4.13.0.0', url: 'https://storsistemas.com.br/aplicativos/storentregador/StorEntregador(4.13.0.0)-release.apk' }
];

const APP_GROUPS = [
  { id: 'storgarcom', label: 'StorGarçom', Icon: Smartphone, items: STOR_GARCOM_VERSIONS },
  { id: 'storentregador', label: 'StorEntregador', Icon: Truck, items: STOR_ENTREGADOR_VERSIONS }
];

const QRGenerator = () => {
  const [activeApp, setActiveApp] = useState('storgarcom');
  const [content, setContent] = useState(STOR_GARCOM_VERSIONS[0].url);
  const [copiedImage, setCopiedImage] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const qrRef = useRef(null);

  const currentGroup = useMemo(
    () => APP_GROUPS.find((g) => g.id === activeApp) || APP_GROUPS[0],
    [activeApp]
  );

  const activePreset = useMemo(() => {
    const trimmed = content.trim();
    for (const group of APP_GROUPS) {
      const found = group.items.find((item) => item.url === trimmed);
      if (found) {
        return { appLabel: group.label, version: found.version };
      }
    }
    return null;
  }, [content]);

  const hasContent = content.trim().length > 0;

  const handleSelectApp = (group) => {
    setActiveApp(group.id);
    const matchesGroup = group.items.some((item) => item.url === content.trim());
    if (!matchesGroup) {
      setContent(group.items[0].url);
      setCopiedImage(false);
      setCopiedLink(false);
    }
  };

  const handleSelectVersion = (url) => {
    setContent(url);
    setCopiedImage(false);
    setCopiedLink(false);
  };

  const handleDownload = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    const suffix = activePreset ? `${activePreset.appLabel.toLowerCase()}-${activePreset.version}` : 'personalizado';
    a.download = `qrcode-${suffix}.png`;
    a.href = url;
    a.click();
  };

  const handleCopyImage = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 2000);
      } catch (err) {
        console.error('Failed to copy image', err);
      }
    });
  };

  const handleCopyLink = async () => {
    if (!hasContent) return;
    try {
      await navigator.clipboard.writeText(content.trim());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error('Failed to copy link', err);
    }
  };

  return (
    <motion.div
      className="qr-app-container"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25 }}
    >
      <div className="qr-wrapper">
        <div className="qr-header">
          <div className="qr-icon-wrapper">
            <QrCode size={26} />
          </div>
          <div className="qr-header-text">
            <h1>Gerador de QR Code</h1>
            <p className="subtitle">Links diretos de instalação StorSistemas ou qualquer URL personalizada</p>
          </div>
        </div>

        <div className="qr-layout">
          {/* Coluna Esquerda: Seleção de App, Grade de Versões e Link */}
          <div className="qr-input-section">
            <div className="qr-section-label">Aplicativo</div>
            <div className="app-segmented-tabs" role="tablist" aria-label="Selecionar aplicativo">
              {APP_GROUPS.map(({ id, label, Icon, items }) => {
                const isActive = activeApp === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`app-tab-btn ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectApp({ id, label, Icon, items })}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                    <span className="app-tab-count">{items.length}</span>
                  </button>
                );
              })}
            </div>

            <div className="version-selector">
              <div className="version-selector-head">
                <label>Versão ({currentGroup.label})</label>
                <span className="version-hint">Mais recentes no topo</span>
              </div>
              <div className="version-grid">
                {currentGroup.items.map((item, idx) => {
                  const isSelected = content.trim() === item.url;
                  const isLatest = idx === 0;
                  return (
                    <button
                      type="button"
                      key={item.url}
                      className={`version-pill-btn ${isSelected ? 'active' : ''} ${isLatest ? 'is-latest' : ''}`}
                      onClick={() => handleSelectVersion(item.url)}
                      title={item.url}
                    >
                      <span className="version-code">{item.version}</span>
                      {isLatest && <span className="version-latest-tag">Nova</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="input-group">
              <div className="input-group-head">
                <label htmlFor="qr-content">Conteúdo / URL do QR Code</label>
                {hasContent && (
                  <button
                    type="button"
                    className="btn-clear-input"
                    onClick={() => {
                      setContent('');
                      setCopiedImage(false);
                      setCopiedLink(false);
                    }}
                  >
                    <X size={13} /> Limpar
                  </button>
                )}
              </div>
              <textarea
                id="qr-content"
                placeholder="Cole um link APK, endereço web ou texto simples..."
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setCopiedImage(false);
                  setCopiedLink(false);
                }}
                rows={3}
              />
            </div>
          </div>

          {/* Coluna Direita: Pré-visualização em tempo real e ações */}
          <div className="qr-result-section">
            <AnimatePresence mode="wait">
              {hasContent ? (
                <motion.div
                  key="generated"
                  className="qr-display-card success"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                >
                  <div className="qr-active-meta">
                    <span className="dot-success" />
                    <span>
                      {activePreset
                        ? `${activePreset.appLabel} • v${activePreset.version}`
                        : 'Conteúdo Personalizado'}
                    </span>
                  </div>

                  <div className="canvas-wrapper" ref={qrRef}>
                    <QRCodeCanvas
                      value={content.trim()}
                      size={200}
                      level="H"
                      includeMargin={false}
                      fgColor="#090d16"
                      bgColor="#ffffff"
                    />
                  </div>

                  <p className="qr-scan-hint">Aponte a câmera do celular para baixar direto</p>

                  <div className="action-buttons-grid">
                    <button type="button" className="btn-qr-action primary" onClick={handleDownload}>
                      <Download size={15} /> Baixar PNG
                    </button>
                    <button
                      type="button"
                      className={`btn-qr-action ${copiedImage ? 'copied' : ''}`}
                      onClick={handleCopyImage}
                    >
                      {copiedImage ? <Check size={15} /> : <Copy size={15} />}
                      {copiedImage ? 'Imagem Copiada' : 'Copiar Imagem'}
                    </button>
                    <button
                      type="button"
                      className={`btn-qr-action full-span ${copiedLink ? 'copied' : ''}`}
                      onClick={handleCopyLink}
                    >
                      {copiedLink ? <Check size={15} /> : <Link2 size={15} />}
                      {copiedLink ? 'Link Copiado!' : 'Copiar Link'}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="placeholder"
                  className="qr-display-card empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="placeholder-icon">
                    <QrCode size={48} opacity={0.3} />
                  </div>
                  <p>Selecione uma versão ao lado ou digite um link para gerar o QR Code.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default QRGenerator;
