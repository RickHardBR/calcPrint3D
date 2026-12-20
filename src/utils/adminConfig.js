export const ADMIN_EMAILS = ['rickhard@bol.com.br', 'rickhhard@gmail.com'];

export const isAdminEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
};

export const resolveIsAdmin = (profile, user) =>
  Boolean(profile?.is_admin) || isAdminEmail(user?.email);
