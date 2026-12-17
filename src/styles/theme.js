const shared = {
  gradients: {
    brand: 'linear-gradient(135deg, #ff6b35, #1e3a8a)',
    flame: 'linear-gradient(100deg, #1E3A8A 0%, #D7263D 55%, #FF6A1A 100%)',
    button: 'linear-gradient(135deg, #ff6b35, #e55a2e)',
    production: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
    success: 'linear-gradient(135deg, #10b981, #059669)',
  },
  fonts: {
    display: "'Bricolage Grotesque', 'Inter', system-ui, sans-serif",
    body: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  radius: '14px',
};

export const darkTheme = {
  ...shared,
  mode: 'dark',
  colors: {
    primary: '#ff6b35',
    primaryDark: '#e55a2e',
    ember: '#FF6A1A',
    phoenix: '#D7263D',
    secondary: '#1e3a8a',
    blueLight: '#3b82f6',
    background: '#0b1120',
    surface: '#111a2e',
    card: '#1a2540',
    cardHover: '#22304f',
    headerBg: 'rgba(17, 26, 46, 0.85)',
    inputBg: '#0b1120',
    white: '#FFFFFF',
    text: '#f8fafc',
    textLight: '#a9b6cc',
    border: '#2c3b5c',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
  },
  shadow: '0 10px 30px rgba(0, 0, 0, 0.35)',
};

export const lightTheme = {
  ...shared,
  mode: 'light',
  colors: {
    primary: '#ff6b35',
    primaryDark: '#e55a2e',
    ember: '#FF6A1A',
    phoenix: '#D7263D',
    secondary: '#1e3a8a',
    blueLight: '#3b82f6',
    background: '#eef2f8',
    surface: '#ffffff',
    card: '#f1f4fa',
    cardHover: '#e4eaf5',
    headerBg: 'rgba(255, 255, 255, 0.88)',
    inputBg: '#f8fafc',
    white: '#FFFFFF',
    text: '#0f172a',
    textLight: '#4b5870',
    border: '#d5dcea',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
  },
  shadow: '0 10px 30px rgba(15, 23, 42, 0.12)',
};

export const theme = darkTheme;
