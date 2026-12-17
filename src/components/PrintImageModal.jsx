import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import {
  ImagePlus,
  Printer,
  Trash2,
  Upload,
  X,
  ClipboardPaste,
  FilePlus2,
  Maximize2,
} from 'lucide-react';

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1000;
  background-color: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
`;

const ModalCard = styled.div`
  width: 100%;
  max-width: 560px;
  max-height: 92vh;
  overflow-y: auto;
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 16px;
  padding: 22px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
`;

const TitleBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const ModalTitle = styled.h3`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.1rem;
  font-weight: 800;
  color: ${({ theme }) => theme.colors.text};
  margin: 0;

  svg {
    color: ${({ theme }) => theme.colors.primary};
    flex-shrink: 0;
  }
`;

const ModalSubtitle = styled.p`
  font-size: 0.85rem;
  color: ${({ theme }) => theme.colors.textLight};
  margin: 0;
  line-height: 1.4;
`;

const CloseBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.textLight};
  cursor: pointer;
  flex-shrink: 0;
  transition: border-color 0.15s, color 0.15s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const DropZone = styled.div`
  border: 2px dashed
    ${({ theme, $dragging }) =>
      $dragging ? theme.colors.primary : theme.colors.border};
  background-color: ${({ theme, $dragging }) =>
    $dragging ? `${theme.colors.primary}14` : theme.colors.surface};
  border-radius: 12px;
  padding: 24px 16px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;

const DropIconWrap = styled.div`
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background-color: ${({ theme }) => `${theme.colors.primary}1A`};
  color: ${({ theme }) => theme.colors.primary};
  display: flex;
  align-items: center;
  justify-content: center;
`;

const DropMainText = styled.p`
  font-size: 0.92rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
  margin: 0;
`;

const DropHint = styled.p`
  font-size: 0.8rem;
  color: ${({ theme }) => theme.colors.textLight};
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-wrap: wrap;

  kbd {
    background-color: ${({ theme }) => theme.colors.card};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: 5px;
    padding: 1px 6px;
    font-size: 0.76rem;
    font-weight: 700;
    color: ${({ theme }) => theme.colors.text};
  }
`;

const HiddenFileInput = styled.input`
  display: none;
`;

const PreviewSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const PreviewFrame = styled.div`
  position: relative;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 12px;
  background-color: ${({ theme }) => theme.colors.surface};
  padding: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const PreviewImg = styled.img`
  max-width: 100%;
  max-height: 220px;
  object-fit: contain;
  border-radius: 8px;
`;

const PreviewActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
`;

const SmallBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid
    ${({ theme, $danger }) =>
      $danger ? `${theme.colors.danger || '#ef4444'}55` : theme.colors.border};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme, $danger }) =>
    $danger ? theme.colors.danger || '#ef4444' : theme.colors.text};
  transition: border-color 0.15s;

  &:hover {
    border-color: ${({ theme, $danger }) =>
      $danger ? theme.colors.danger || '#ef4444' : theme.colors.primary};
  }
`;

const FitOptionsGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const FitLabel = styled.span`
  font-size: 0.82rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
`;

const FitGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const FitOptionCard = styled.button`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 11px 12px;
  border-radius: 10px;
  text-align: left;
  cursor: pointer;
  border: 1.5px solid
    ${({ theme, $active }) =>
      $active ? theme.colors.primary : theme.colors.border};
  background-color: ${({ theme, $active }) =>
    $active ? `${theme.colors.primary}14` : theme.colors.surface};
  transition: border-color 0.15s, background-color 0.15s;

  strong {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.84rem;
    color: ${({ theme }) => theme.colors.text};
  }

  span {
    font-size: 0.76rem;
    color: ${({ theme }) => theme.colors.textLight};
    line-height: 1.35;
  }
`;

const ErrorText = styled.p`
  font-size: 0.82rem;
  color: ${({ theme }) => theme.colors.danger || '#ef4444'};
  margin: 0;
`;

const FooterRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 6px;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`;

const ActionBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border-radius: 10px;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  border: 1px solid
    ${({ theme, $primary }) => ($primary ? 'transparent' : theme.colors.border)};
  background: ${({ theme, $primary }) =>
    $primary ? theme.gradients.button : theme.colors.surface};
  color: ${({ theme, $primary }) =>
    $primary ? theme.colors.white : theme.colors.text};
  transition: transform 0.15s, border-color 0.15s, filter 0.15s, opacity 0.15s;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    ${({ $primary, theme }) =>
      $primary ? 'filter: brightness(1.08);' : `border-color: ${theme.colors.primary};`}
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

/**
 * Modal exibido antes de imprimir/salvar PDF para permitir anexar uma imagem opcional
 * (por arquivo, arrastar e soltar ou Ctrl+V) abaixo do conteúdo do relatório.
 */
export const PrintImageModal = ({
  isOpen = false,
  reportType = 'client',
  onClose,
  onConfirm,
}) => {
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [fitMode, setFitMode] = useState('fit');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  const loadImageFile = useCallback((file) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMsg('Formato não suportado. Envie ou cole uma imagem PNG, JPG ou WebP.');
      return;
    }

    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setErrorMsg('Não foi possível ler a imagem selecionada.');
    };
    reader.readAsDataURL(file);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    const handlePaste = (event) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            loadImageFile(file);
            return;
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('paste', handlePaste);
    };
  }, [isOpen, onClose, loadImageFile]);

  if (!isOpen) return null;

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      loadImageFile(file);
    }
    event.target.value = '';
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      loadImageFile(file);
    }
  };

  const reportLabel =
    reportType === 'seller'
      ? 'Relatório do Vendedor'
      : 'Orçamento do Cliente';

  return (
    <Backdrop
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-image-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <ModalCard>
        <ModalHeader>
          <TitleBlock>
            <ModalTitle id="print-image-modal-title">
              <ImagePlus size={20} />
              Incluir imagem no relatório?
            </ModalTitle>
            <ModalSubtitle>
              Você pode anexar uma imagem abaixo de todo o conteúdo do{' '}
              <strong>{reportLabel}</strong> antes de imprimir ou salvar em PDF.
            </ModalSubtitle>
          </TitleBlock>
          <CloseBtn
            type="button"
            aria-label="Fechar janela"
            onClick={() => onClose?.()}
          >
            <X size={16} />
          </CloseBtn>
        </ModalHeader>

        <HiddenFileInput
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Selecionar arquivo de imagem"
          onChange={handleFileChange}
        />

        {!imageDataUrl ? (
          <DropZone
            $dragging={isDragging}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <DropIconWrap>
              <Upload size={22} />
            </DropIconWrap>
            <DropMainText>
              Clique para escolher um arquivo ou arraste a imagem aqui
            </DropMainText>
            <DropHint>
              <ClipboardPaste size={14} />
              Ou pressione <kbd>Ctrl</kbd> + <kbd>V</kbd> para colar uma imagem copiada
            </DropHint>
          </DropZone>
        ) : (
          <PreviewSection>
            <PreviewFrame>
              <PreviewImg src={imageDataUrl} alt="Pré-visualização da imagem anexada" />
            </PreviewFrame>

            <PreviewActions>
              <SmallBtn
                type="button"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                Trocar imagem
              </SmallBtn>
              <SmallBtn
                type="button"
                $danger
                onClick={() => {
                  setImageDataUrl('');
                  setErrorMsg('');
                }}
              >
                <Trash2 size={14} />
                Remover imagem
              </SmallBtn>
            </PreviewActions>

            <FitOptionsGroup>
              <FitLabel>Como posicionar a imagem no PDF:</FitLabel>
              <FitGrid role="radiogroup" aria-label="Posicionamento da imagem no PDF">
                <FitOptionCard
                  type="button"
                  role="radio"
                  aria-checked={fitMode === 'fit'}
                  $active={fitMode === 'fit'}
                  onClick={() => setFitMode('fit')}
                >
                  <strong>
                    <Maximize2 size={14} />
                    Redimensionar para caber
                  </strong>
                  <span>
                    Ajusta o tamanho da imagem abaixo do relatório na mesma página.
                  </span>
                </FitOptionCard>

                <FitOptionCard
                  type="button"
                  role="radio"
                  aria-checked={fitMode === 'new-page'}
                  $active={fitMode === 'new-page'}
                  onClick={() => setFitMode('new-page')}
                >
                  <strong>
                    <FilePlus2 size={14} />
                    Jogar em uma nova página
                  </strong>
                  <span>
                    Insere uma quebra de página e exibe a imagem inteira na página seguinte.
                  </span>
                </FitOptionCard>
              </FitGrid>
            </FitOptionsGroup>
          </PreviewSection>
        )}

        {errorMsg && <ErrorText role="alert">{errorMsg}</ErrorText>}

        <FooterRow>
          <ActionBtn type="button" onClick={() => onClose?.()}>
            Cancelar
          </ActionBtn>
          <ActionBtn type="button" onClick={() => onConfirm?.(null)}>
            <Printer size={15} />
            Imprimir sem imagem
          </ActionBtn>
          <ActionBtn
            type="button"
            $primary
            disabled={!imageDataUrl}
            onClick={() =>
              onConfirm?.({
                dataUrl: imageDataUrl,
                fitMode,
              })
            }
          >
            <Printer size={15} />
            Imprimir com imagem
          </ActionBtn>
        </FooterRow>
      </ModalCard>
    </Backdrop>
  );
};
