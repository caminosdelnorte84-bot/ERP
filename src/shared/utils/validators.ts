export const isEmailValid = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

export const isCuitValid = (cuit: string): boolean => {
  const cleaned = cuit.trim().replace(/[-\s]/g, '');
  return /^(\d{8}|\d{11})$/.test(cleaned);
};
