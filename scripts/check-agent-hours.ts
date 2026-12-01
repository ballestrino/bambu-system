// Planillas de horas en el agente (feature 79, docs/agent.md "Planillas de
// horas"): leer un .xlsx, el texto que ve el modelo, el historial, el esquema
// del mensaje y compareHoursSheet contra las visitas.
import { agentSheetReadChecks } from "./agent-sheet-read-checks";
import "./agent-hours-compare-checks";

agentSheetReadChecks
  .then(() => console.log("Agent hours checks passed"))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
