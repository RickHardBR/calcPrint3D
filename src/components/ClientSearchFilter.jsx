import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { ChevronDown, Search, X } from 'lucide-react';

const Container = styled.div`
  position: relative;
  width: 100%;
  max-width: ${({ $fullWidth }) => ($fullWidth ? '100%' : '340px')};
  flex: 1;
  min-width: 220px;
`;

const InputWrap = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1.5px solid
    ${({ theme, $focused }) => ($focused ? theme.colors.primary : theme.colors.border)};
  border-radius: 10px;
  padding: 0 10px;
  height: 38px;
  transition: border-color 0.15s, box-shadow 0.15s, background-color 0.15s;
  box-shadow: ${({ theme, $focused }) =>
    $focused ? `0 0 0 3px ${theme.colors.primary}26` : 'none'};

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
  }
`;

const SearchIconWrap = styled.span`
  display: inline-flex;
  align-items: center;
  color: ${({ theme, $active }) =>
    $active ? theme.colors.primary : theme.colors.textLight};
  flex-shrink: 0;
`;

const SearchInput = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.86rem;
  font-weight: 500;
  outline: none;
  height: 100%;

  &::placeholder {
    color: ${({ theme }) => theme.colors.textLight};
    opacity: 0.8;
  }
`;

const IconButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.textLight};
  cursor: pointer;
  padding: 3px;
  border-radius: 6px;
  flex-shrink: 0;
  transition: color 0.15s, background-color 0.15s;

  &:hover {
    color: ${({ theme }) => theme.colors.primary};
    background-color: ${({ theme }) => `${theme.colors.primary}1A`};
  }
`;

const Dropdown = styled.ul`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 40;
  list-style: none;
  margin: 0;
  padding: 6px;
  max-height: 220px;
  overflow-y: auto;
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 12px;
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.35);
`;

const OptionItem = styled.li`
  & + & {
    margin-top: 2px;
  }
`;

const OptionButton = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  text-align: left;
  font-size: 0.84rem;
  font-weight: ${({ $selected }) => ($selected ? 700 : 500)};
  background: ${({ theme, $selected }) =>
    $selected ? `${theme.colors.primary}22` : 'transparent'};
  color: ${({ theme, $selected }) =>
    $selected ? theme.colors.primary : theme.colors.text};
  transition: background-color 0.12s, color 0.12s;

  &:hover {
    background-color: ${({ theme }) => `${theme.colors.primary}18`};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const OptionName = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CountBadge = styled.span`
  font-size: 0.74rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background-color: ${({ theme, $selected }) =>
    $selected ? theme.colors.primary : theme.colors.surface};
  color: ${({ theme, $selected }) =>
    $selected ? theme.colors.white : theme.colors.textLight};
  border: 1px solid
    ${({ theme, $selected }) => ($selected ? 'transparent' : theme.colors.border)};
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
`;

const EmptyOption = styled.li`
  padding: 10px 12px;
  font-size: 0.82rem;
  color: ${({ theme }) => theme.colors.textLight};
  text-align: center;
`;

const normalizeText = (value = '') =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * Campo de busca (search/autocomplete) estilizado nas cores da aplicação
 * para filtrar pedidos por cliente sem exibir dezenas de botões.
 */
export const ClientSearchFilter = ({
  id = 'client-search-filter',
  groups = [],
  value = '__all__',
  onChange,
  allowAll = true,
  allLabel = 'Todos os clientes',
  totalCount = 0,
  placeholder = 'Buscar cliente...',
  fullWidth = false,
  ariaLabel = 'Buscar cliente',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.key === value) || null,
    [groups, value]
  );

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setQuery('');
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setQuery('');
        inputRef.current?.blur();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const filteredGroups = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return groups;
    return groups.filter((group) => normalizeText(group.label).includes(q));
  }, [groups, query]);

  const displayValue = isOpen
    ? query
    : selectedGroup
      ? `${selectedGroup.label} (${selectedGroup.entries.length})`
      : '';

  const effectivePlaceholder = selectedGroup
    ? `${selectedGroup.label} (${selectedGroup.entries.length})`
    : allowAll && value === '__all__'
      ? `${placeholder} (${allLabel})`
      : placeholder;

  const handleSelect = (nextKey) => {
    onChange?.(nextKey);
    setQuery('');
    setIsOpen(false);
  };

  const handleClear = () => {
    setQuery('');
    if (allowAll) {
      onChange?.('__all__');
    } else if (groups[0]) {
      onChange?.(groups[0].key);
    }
    inputRef.current?.focus();
  };

  const showClearBtn = Boolean(query) || (allowAll && value !== '__all__');

  return (
    <Container ref={containerRef} $fullWidth={fullWidth}>
      <InputWrap $focused={isOpen}>
        <SearchIconWrap $active={isOpen || Boolean(selectedGroup)}>
          <Search size={15} />
        </SearchIconWrap>
        <SearchInput
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={effectivePlaceholder}
          value={displayValue}
          onFocus={() => {
            setIsOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
        />
        {showClearBtn ? (
          <IconButton
            type="button"
            aria-label="Limpar busca de cliente"
            title="Limpar filtro"
            onClick={handleClear}
          >
            <X size={15} />
          </IconButton>
        ) : (
          <IconButton
            type="button"
            aria-label="Abrir lista de clientes"
            tabIndex={-1}
            onClick={() => {
              setIsOpen((prev) => !prev);
              setQuery('');
              inputRef.current?.focus();
            }}
          >
            <ChevronDown
              size={15}
              style={{
                transform: isOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.15s',
              }}
            />
          </IconButton>
        )}
      </InputWrap>

      {isOpen && (
        <Dropdown role="listbox" aria-label="Clientes encontrados">
          {allowAll && (!query.trim() || normalizeText(allLabel).includes(normalizeText(query))) && (
            <OptionItem role="option" aria-selected={value === '__all__'}>
              <OptionButton
                type="button"
                $selected={value === '__all__'}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect('__all__')}
              >
                <OptionName>{allLabel}</OptionName>
                <CountBadge $selected={value === '__all__'}>
                  {totalCount}
                </CountBadge>
              </OptionButton>
            </OptionItem>
          )}

          {filteredGroups.map((group) => {
            const isSelected = group.key === value;
            return (
              <OptionItem key={group.key} role="option" aria-selected={isSelected}>
                <OptionButton
                  type="button"
                  $selected={isSelected}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(group.key)}
                >
                  <OptionName>{group.label}</OptionName>
                  <CountBadge $selected={isSelected}>
                    {group.entries.length}
                  </CountBadge>
                </OptionButton>
              </OptionItem>
            );
          })}

          {filteredGroups.length === 0 &&
            !(allowAll && normalizeText(allLabel).includes(normalizeText(query))) && (
              <EmptyOption>Nenhum cliente encontrado para &ldquo;{query}&rdquo;.</EmptyOption>
            )}
        </Dropdown>
      )}
    </Container>
  );
};
