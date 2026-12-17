import React, { useRef, useState } from 'react';
import styled from 'styled-components';
import { ChevronDown, ChevronUp, ImagePlus, Store, X } from 'lucide-react';
import { Input, InputGroup, Label } from './shared';
import {
  hasCustomSellerData,
  isSafeImageDataUrl,
  processLogoFile,
} from '../utils/sellerProfile';

const ProfileWrapper = styled.div`
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 12px;
  margin-bottom: 18px;
  overflow: hidden;
`;

const ToggleHeader = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 16px;
  background: transparent;
  border: none;
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;
  text-align: left;
  transition: background-color 0.15s;

  &:hover {
    background-color: ${({ theme }) => theme.colors.cardHover};
  }
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
`;

const HeaderTitle = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: ${({ theme }) => theme.fonts.display};
  font-size: 0.96rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};

  svg {
    color: ${({ theme }) => theme.colors.primary};
    flex-shrink: 0;
  }
`;

const StatusPill = styled.span`
  font-size: 0.76rem;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  background-color: ${({ theme, $custom }) =>
    $custom ? 'rgba(16, 185, 129, 0.14)' : theme.colors.surface};
  color: ${({ theme, $custom }) =>
    $custom ? theme.colors.success : theme.colors.textLight};
  border: 1px solid ${({ theme, $custom }) =>
    $custom ? 'rgba(16, 185, 129, 0.38)' : theme.colors.border};
`;

const Body = styled.div`
  padding: 14px 16px 16px;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`;

const LogoRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
`;

const LogoPreview = styled.img`
  width: 48px;
  height: 48px;
  border-radius: 10px;
  object-fit: contain;
  background-color: #ffffff;
  border: 1px solid ${({ theme }) => theme.colors.border};
  padding: 3px;
`;

const LogoButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 13px;
  border-radius: 9px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.primary};
  }
`;

const RemoveLogoButton = styled(LogoButton)`
  &:hover {
    border-color: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.error};
  }
`;

const FieldsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 14px;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const FullWidthGroup = styled(InputGroup)`
  grid-column: 1 / -1;
`;

const FooterRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 2px;
`;

const HintText = styled.p`
  font-size: 0.78rem;
  color: ${({ theme }) => theme.colors.textLight};
`;

const ClearDataButton = styled.button`
  background: transparent;
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textLight};
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.error};
  }
`;

const ErrorText = styled.p`
  font-size: 0.8rem;
  color: ${({ theme }) => theme.colors.error};
  margin-bottom: 10px;
`;

/**
 * Formulário recolhível para o usuário personalizar os relatórios com sua própria empresa e logo.
 */
export const SellerProfileForm = ({ profile, onChangeProfile, onResetProfile }) => {
  const [expanded, setExpanded] = useState(false);
  const [logoError, setLogoError] = useState('');
  const fileInputRef = useRef(null);

  const hasCustomData = hasCustomSellerData(profile);
  const hasValidLogo = isSafeImageDataUrl(profile?.logoDataUrl);
  const badgeText = (profile?.businessName || '').trim()
    ? `Personalizado: ${profile.businessName.trim()}`
    : hasCustomData
      ? 'Personalizado'
      : 'Marca padrão (Fênix Calc - 3D)';

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setLogoError('');
    try {
      const processed = await processLogoFile(file);
      onChangeProfile(processed);
    } catch (err) {
      setLogoError(err?.message || 'Erro ao carregar a logo.');
    }
  };

  const handleRemoveLogo = () => {
    setLogoError('');
    onChangeProfile({ logoDataUrl: '', logoWidth: 0, logoHeight: 0 });
  };

  return (
    <ProfileWrapper>
      <ToggleHeader
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
      >
        <HeaderLeft>
          <HeaderTitle>
            <Store size={17} />
            Dados da Empresa / Vendedor (para o Relatório)
          </HeaderTitle>
          <StatusPill $custom={hasCustomData}>{badgeText}</StatusPill>
        </HeaderLeft>
        {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </ToggleHeader>

      {expanded && (
        <Body>
          <LogoRow>
            {hasValidLogo && (
              <LogoPreview
                src={profile.logoDataUrl}
                alt={`Logo de ${profile.businessName || 'empresa'}`}
              />
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Selecionar arquivo de logo"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <LogoButton
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={15} />
              {hasValidLogo ? 'Trocar Logo' : 'Enviar Logo (PNG/JPG)'}
            </LogoButton>
            {hasValidLogo && (
              <RemoveLogoButton type="button" onClick={handleRemoveLogo}>
                <X size={15} />
                Remover Logo
              </RemoveLogoButton>
            )}
          </LogoRow>

          {logoError && <ErrorText role="alert">{logoError}</ErrorText>}

          <FieldsGrid>
            <InputGroup>
              <Label htmlFor="seller-business-name">Nome da Empresa / Vendedor</Label>
              <Input
                id="seller-business-name"
                type="text"
                placeholder="Ex: Studio 3D Prints"
                value={profile?.businessName || ''}
                onChange={(e) => onChangeProfile({ businessName: e.target.value })}
              />
            </InputGroup>

            <InputGroup>
              <Label htmlFor="seller-phone">Telefone / WhatsApp</Label>
              <Input
                id="seller-phone"
                type="text"
                placeholder="Ex: (11) 99999-9999"
                value={profile?.phone || ''}
                onChange={(e) => onChangeProfile({ phone: e.target.value })}
              />
            </InputGroup>

            <InputGroup>
              <Label htmlFor="seller-contact">Instagram / E-mail</Label>
              <Input
                id="seller-contact"
                type="text"
                placeholder="Ex: @studio3d ou contato@loja.com"
                value={profile?.contact || ''}
                onChange={(e) => onChangeProfile({ contact: e.target.value })}
              />
            </InputGroup>

            <InputGroup>
              <Label htmlFor="seller-document">CPF / CNPJ (Opcional)</Label>
              <Input
                id="seller-document"
                type="text"
                placeholder="Ex: 00.000.000/0001-00"
                value={profile?.document || ''}
                onChange={(e) => onChangeProfile({ document: e.target.value })}
              />
            </InputGroup>

            <FullWidthGroup>
              <Label htmlFor="seller-notes">Observações / Rodapé do Orçamento</Label>
              <Input
                id="seller-notes"
                type="text"
                placeholder="Ex: Orçamento válido por 7 dias · Chave PIX: ..."
                value={profile?.notes || ''}
                onChange={(e) => onChangeProfile({ notes: e.target.value })}
              />
            </FullWidthGroup>
          </FieldsGrid>

          <FooterRow>
            <HintText>
              Salvo apenas neste navegador. Preencher nome ou logo substitui a marca padrão nos relatórios.
            </HintText>
            {hasCustomData && (
              <ClearDataButton type="button" onClick={onResetProfile}>
                Limpar dados
              </ClearDataButton>
            )}
          </FooterRow>
        </Body>
      )}
    </ProfileWrapper>
  );
};
