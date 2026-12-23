// Números que se repiten de un presupuesto a otro (el boleto, los aportes del
// conversor): se propone el último que se usó en este navegador. Solo es una
// comodidad: sin localStorage se propone el de siempre.
const KEYS = {
  ticketPrice: "bambu.budgets.ticket-price",
  personalPercent: "bambu.budgets.personal-percent",
} as const;

type NumberPreference = keyof typeof KEYS;

export const readNumberPreference = (name: NumberPreference, fallback: number) => {
  try {
    const value = Number(window.localStorage.getItem(KEYS[name]));
    return value > 0 ? value : fallback;
  } catch {
    return fallback;
  }
};

export const saveNumberPreference = (name: NumberPreference, value: number) => {
  try {
    window.localStorage.setItem(KEYS[name], String(value));
  } catch {
    // Sin almacenamiento no se recuerda: no es un error para quien usa la app.
  }
};
