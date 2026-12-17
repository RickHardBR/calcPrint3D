import React, { useState } from 'react';
import styled from 'styled-components';
import { LogIn, UserPlus, Mail, Lock, User } from 'lucide-react';
import { FenixLogo } from './FenixLogo';
import { Input, InputGroup, Label } from './shared';

const Wrapper = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background-color: ${({ theme }) => theme.colors.background};
`;

const AuthCard = styled.div`
  width: 100%;
  max-width: 440px;
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 18px;
  padding: 28px 24px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const BrandHeader = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
`;

const BrandTitle = styled.h1`
  font-size: 1.55rem;
  font-weight: 800;
  margin: 0;
  color: ${({ theme }) => theme.colors.text};

  span {
    color: ${({ theme }) => theme.colors.primary};
  }
`;

const BrandSub = styled.p`
  font-size: 0.88rem;
  color: ${({ theme }) => theme.colors.textLight};
  margin: 0;
`;

const TabsRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  background-color: ${({ theme }) => theme.colors.surface};
  padding: 4px;
  border-radius: 12px;
  border: 1px solid ${({ theme }) => theme.colors.border};
`;

const TabBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 12px;
  border-radius: 9px;
  font-size: 0.88rem;
  font-weight: 700;
  border: none;
  cursor: pointer;
  background: ${({ theme, $active }) =>
    $active ? theme.gradients.button : 'transparent'};
  color: ${({ theme, $active }) =>
    $active ? theme.colors.white : theme.colors.textLight};
  transition: filter 0.15s, color 0.15s;

  &:hover {
    color: ${({ theme, $active }) =>
      $active ? theme.colors.white : theme.colors.text};
  }
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const LabelRow = styled(Label)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const SubmitBtn = styled.button`
  margin-top: 6px;
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 16px;
  border-radius: 11px;
  border: none;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  background: ${({ theme }) => theme.gradients.button};
  color: ${({ theme }) => theme.colors.white};
  transition: transform 0.15s, filter 0.15s, opacity 0.15s;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    filter: brightness(1.07);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const Feedback = styled.div`
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 0.84rem;
  line-height: 1.4;
  border: 1px solid
    ${({ theme, $type }) =>
      $type === 'success'
        ? theme.colors.success || '#10b981'
        : theme.colors.danger || '#ef4444'};
  background-color: ${({ $type }) =>
    $type === 'success' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)'};
  color: ${({ theme }) => theme.colors.text};
`;

const translateAuthError = (message = '') => {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar (verifique sua caixa de entrada).';
  }
  if (lower.includes('user already registered')) {
    return 'Este e-mail já está cadastrado. Tente fazer login.';
  }
  if (lower.includes('password should be at least')) {
    return 'A senha deve ter pelo menos 6 caracteres.';
  }
  return message || 'Não foi possível concluir a autenticação. Tente novamente.';
};

/**
 * Tela de Login e Cadastro do Fênix Calc - 3D.
 */
export const AuthScreen = ({ onSignIn, onSignUp }) => {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback(null);

    if (!email.trim() || !password) {
      setFeedback({ type: 'error', text: 'Preencha e-mail e senha.' });
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await onSignIn({ email, password });
        if (error) {
          setFeedback({ type: 'error', text: translateAuthError(error.message) });
        }
      } else {
        const { data, error } = await onSignUp({ email, password, fullName });
        if (error) {
          setFeedback({ type: 'error', text: translateAuthError(error.message) });
        } else if (!data?.session) {
          setFeedback({
            type: 'success',
            text: 'Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.',
          });
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Wrapper>
      <AuthCard>
        <BrandHeader>
          <FenixLogo size={54} />
          <BrandTitle>
            Fênix <span>Calc - 3D</span>
          </BrandTitle>
          <BrandSub>
            Entre na sua conta para salvar seus dados, orçamentos e configurações.
          </BrandSub>
        </BrandHeader>

        <TabsRow role="tablist" aria-label="Modo de acesso">
          <TabBtn
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            $active={mode === 'login'}
            onClick={() => {
              setMode('login');
              setFeedback(null);
            }}
          >
            <LogIn size={16} />
            Entrar
          </TabBtn>
          <TabBtn
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            $active={mode === 'signup'}
            onClick={() => {
              setMode('signup');
              setFeedback(null);
            }}
          >
            <UserPlus size={16} />
            Criar Conta
          </TabBtn>
        </TabsRow>

        <Form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <InputGroup>
              <LabelRow htmlFor="auth-fullname">
                <User size={14} />
                Nome completo
              </LabelRow>
              <Input
                id="auth-fullname"
                type="text"
                placeholder="Seu nome ou nome do estúdio"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
              />
            </InputGroup>
          )}

          <InputGroup>
            <LabelRow htmlFor="auth-email">
              <Mail size={14} />
              E-mail
            </LabelRow>
            <Input
              id="auth-email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </InputGroup>

          <InputGroup>
            <LabelRow htmlFor="auth-password">
              <Lock size={14} />
              Senha
            </LabelRow>
            <Input
              id="auth-password"
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={6}
              required
            />
          </InputGroup>

          {feedback && (
            <Feedback role="alert" $type={feedback.type}>
              {feedback.text}
            </Feedback>
          )}

          <SubmitBtn type="submit" disabled={submitting}>
            {mode === 'login' ? <LogIn size={18} /> : <UserPlus size={18} />}
            {submitting
              ? 'Aguarde...'
              : mode === 'login'
                ? 'Entrar na Calculadora'
                : 'Criar minha conta'}
          </SubmitBtn>
        </Form>
      </AuthCard>
    </Wrapper>
  );
};
