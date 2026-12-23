import { RECOMMENDED_AGENT_MODE, type AgentMode } from "@/lib/ai/modes";

// El selector del composer: primero el modelo y después el esfuerzo, entre los
// que ofrece ese modelo. Cada par modelo y esfuerzo es un modo. Solo Claude: los
// modos de OpenAI quedan para el historial. Puro.
export type AgentModelChoice = {
  id: string;
  label: string;
  description: string;
  // Del más barato al más caro; el primero es el que se elige al cambiar de
  // modelo.
  modes: readonly AgentMode[];
};

export const AGENT_MODEL_CHOICES: readonly AgentModelChoice[] = [
  {
    id: "haiku-5.5",
    label: "Haiku 5.5",
    description: "Rápido y económico. El recomendado para el día a día.",
    modes: ["haiku_high", "haiku_xhigh"],
  },
  {
    id: "sonnet-5.6",
    label: "Sonnet 5.6",
    description: "Más criterio para correos y presupuestos complejos.",
    modes: ["sonnet_high"],
  },
  {
    id: "opus-5.6",
    label: "Opus 5.6",
    description: "El más capaz de Claude, para análisis exigentes.",
    modes: ["opus_medium"],
  },
];

export const SELECTABLE_MODE_IDS = AGENT_MODEL_CHOICES.flatMap((choice) => choice.modes);

export const isSelectableMode = (mode: AgentMode) => SELECTABLE_MODE_IDS.includes(mode);

export const findModelChoice = (mode: AgentMode) =>
  AGENT_MODEL_CHOICES.find((choice) => choice.modes.includes(mode)) ?? AGENT_MODEL_CHOICES[0];

export const isRecommendedMode = (mode: AgentMode) => mode === RECOMMENDED_AGENT_MODE;

// Al elegir un modelo: el esfuerzo recomendado si lo tiene, si no el primero.
export const defaultModeForChoice = (choice: AgentModelChoice) =>
  choice.modes.find(isRecommendedMode) ?? choice.modes[0];
