// El campo de transporte por líneas (feature 84): lo que muestra y lo que
// escribe en el formulario.
import assert from "node:assert/strict";

import { createFormControl } from "react-hook-form";

import { shownTransportLines } from "../components/budgets/create-budget/transport/transport-lines";
import { listBudgetChanges } from "../components/budgets/edit-budget/budget-edit-changes";
import { transportCostOf } from "../lib/budget-lines";
import { ticketsCost, withTicketsLine } from "../lib/budget-tickets";
import { defaultBudgetValues, type BudgetFormValues } from "../schemas/BudgetSchema";

const lines = [{ name: "Traslado de productos", amount: 1800 }, { name: "Viáticos", amount: 200 }];

// Un monto suelto se ve como una línea y vale lo mismo; en 0 no hay línea.
const loose = shownTransportLines({ transport_items: null, transportation_cost: 500 });
assert.deepEqual(loose, [{ name: "Transporte", amount: 500 }]);
assert.equal(transportCostOf({ transport_items: loose }), 500);
assert.deepEqual(shownTransportLines({ transport_items: null, transportation_cost: 0 }), []);
// Con lista manda la lista, aunque esté vacía.
assert.deepEqual(shownTransportLines({ transport_items: [], transportation_cost: 500 }), []);
assert.equal(shownTransportLines({ transport_items: lines, transportation_cost: 500 }), lines);

// "Calcular boletos": suma o actualiza su línea y no toca las otras.
const withTickets = withTicketsLine(lines, 950.56);
assert.deepEqual(withTickets, [...lines, { name: "Boletos", amount: 950.56 }]);
assert.deepEqual(withTicketsLine(withTickets, 100), [...lines, { name: "Boletos", amount: 100 }]);
assert.deepEqual(withTicketsLine([{ name: " boletos ", amount: 1 }], 9), [{ name: " boletos ", amount: 9 }]);
assert.deepEqual(withTicketsLine([], 9), [{ name: "Boletos", amount: 9 }]);
// El precio del boleto se pide: 3 visitas al mes de 2 personas son 6 viajes.
const trips = { visits: 3, visit_type: "month" as const, employees: 2, team: [] };
assert.equal(ticketsCost(trips, 60), 360);
assert.equal(ticketsCost(trips, 47.5), 285);
assert.equal(ticketsCost(trips), 312);
// Un monto suelto se reemplaza: si no, los boletos contarían dos veces.
assert.deepEqual(withTicketsLine(null, 9), [{ name: "Boletos", amount: 9 }]);

// El formulario del editor: abrir no cambia nada y deshacer vuelve al monto suelto.
const saved: BudgetFormValues = { ...defaultBudgetValues, name: "Oficina", transportation_cost: 500, transport_items: null };
const form = createFormControl<BudgetFormValues>({ defaultValues: saved });
form.control._state.mount = true; // lo que hace useForm al montarse
form.register("transport_items");
form.register("transportation_cost");
const changes = () => listBudgetChanges(saved, form.getValues(), "oficina", "oficina").map((change) => change.field);
assert.equal(form.getValues("transport_items"), null);
assert.deepEqual(changes(), []);
form.setValue("transport_items", lines, { shouldDirty: true });
form.setValue("transportation_cost", transportCostOf(form.getValues()));
assert.deepEqual(form.getValues("transport_items"), lines);
// El monto y sus líneas son un solo cambio, con los dos montos a la vista.
assert.deepEqual(changes(), ["transport_items"]);
const [transport] = listBudgetChanges(saved, form.getValues(), "oficina", "oficina");
assert.equal(transport.label, "Transporte");
assert.equal(transport.from, "$ 500");
assert.equal(transport.to, "$ 2.000 (Traslado de productos $ 1.800, Viáticos $ 200)");
// Un monto suelto que cambia sin líneas se sigue viendo.
assert.deepEqual(
  listBudgetChanges(saved, { ...saved, transportation_cost: 700 }, "a", "a").map((change) => `${change.label} ${change.from} → ${change.to}`),
  ["Transporte $ 500 → $ 700"],
);
form.resetField("transport_items");
form.resetField("transportation_cost");
assert.equal(form.getValues("transport_items"), null);
assert.equal(form.getValues("transportation_cost"), 500);
assert.deepEqual(changes(), []);
