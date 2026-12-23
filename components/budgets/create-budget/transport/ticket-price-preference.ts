import { DEFAULT_TICKET_PRICE } from "@/lib/budget-tickets";

// El último precio del boleto que se usó en este navegador: se propone la
// próxima vez. Solo es una comodidad: sin localStorage se propone el de siempre.
const STORAGE_KEY = "bambu.budgets.ticket-price";

export const readTicketPrice = () => {
  try {
    const value = Number(window.localStorage.getItem(STORAGE_KEY));
    return value > 0 ? value : DEFAULT_TICKET_PRICE;
  } catch {
    return DEFAULT_TICKET_PRICE;
  }
};

export const saveTicketPrice = (price: number) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(price));
  } catch {
    // Sin almacenamiento no se recuerda: no es un error para quien usa la app.
  }
};
