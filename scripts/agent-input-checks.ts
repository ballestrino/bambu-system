import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Prisma } from "@prisma/client";

import {
  budgetOptionToFormValues,
  runBudgetCalculation,
  withEffectiveIva,
} from "../lib/agent/budget-calculation";
import { fallbackConversationTitle, needsModelTitle } from "../lib/agent/conversation-title-rules";
import { selectQuotedSources, type OfficialSource } from "../lib/agent/grounding";
import { toolOk, toPlainResult } from "../lib/agent/tool-result";
import { calculateBudgetInputSchema } from "../schemas/agent-tools";
import { defaultBudgetValues } from "../schemas/BudgetSchema";

// Entradas y salidas de las tools que encontró la revisión de la 39: IVA 0,
// fuentes de un borrador, JSON plano. Lo usa check:agent-tools.
const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

// --- IVA 0: calculateBudgetTotals reads it as 22 (`|| 22`), so accepting it
// labels amounts with IVA as "sin IVA". The tool input refuses it...
const noChanges = Object.fromEntries(
  Object.keys(calculateBudgetInputSchema.shape.changes.shape).map((key) => [key, null])
);
const input = (iva: number | null) => ({ budgetSlug: null, fromDefaults: null, changes: { ...noChanges, iva } });
assert.equal(calculateBudgetInputSchema.safeParse(input(0)).success, false);
assert.equal(calculateBudgetInputSchema.safeParse(input(-5)).success, false);
assert.equal(calculateBudgetInputSchema.safeParse(input(10)).success, true);
// ...and every base (saved budget or unsaved form) starts from the IVA the
// calculation really uses, so inputs, totals and proposals agree.
const zero = withEffectiveIva({ ...defaultBudgetValues, iva: 0 });
assert.equal(zero.iva, 22);
assert.equal(runBudgetCalculation(zero).ivaPercent, zero.iva);
assert.equal(withEffectiveIva({ ...defaultBudgetValues, iva: 10 }).iva, 10);
const stored = budgetOptionToFormValues({
  name: "IVA cero",
  description: null,
  budgetOptions: [{ ...defaultBudgetValues, iva: 0, has_products: true }],
});
assert.equal(stored.iva, 22);
assert.match(read("lib/agent/context.ts"), /const values = withEffectiveIva\(raw\);/);

// --- A draft's sources are the official options it actually quotes.
const source = (sourceOptionId: string, final: number): OfficialSource => ({
  sourceOptionId, officialBudgetId: `off_${sourceOptionId}`, name: sourceOptionId, version: 1, hasProducts: false,
  prices: { net: final / 1.22, ivaAmount: final - final / 1.22, final, hourlyNet: 400 },
});
const quoted = selectQuotedSources([source("a", 9760), source("b", 12200)], [9760, 555]);
assert.deepEqual(quoted.map((item) => item.sourceOptionId), ["a"]);
assert.deepEqual(selectQuotedSources([source("a", 9760)], []), []);

// --- Every tool output is plain JSON at runtime, not only by convention:
// runTool passes each result through toPlainResult.
assert.deepEqual(
  toPlainResult(toolOk({ amount: new Prisma.Decimal("12.50"), at: new Date("2026-09-01T00:00:00.000Z"), skip: undefined })),
  { ok: true, data: { amount: 12.5, at: "2026-09-01T00:00:00.000Z" } }
);
assert.match(read("lib/agent/tool-result.ts"), /return toPlainResult\(await execute\(\)\);/);

// --- Resending a message id only works for the same user text; the model's
// title never overwrites a rename; the monthly top 10 ranks priced usage.
const store = read("lib/agent/conversation-store.ts");
assert.match(store, /existing\.role !== "USER" \|\| existing\.text !== text/);
assert.match(read("lib/agent/conversation-title.ts"), /where: \{ id: input\.conversationId, title: input\.replaceTitle \}/);
assert.match(read("data/agent/usage.ts"), /conversationId: \{ not: null \}, costUsd: \{ not: null \}/);

// --- The model title: while there is no answer (a failed first turn too),
// and only over the first message's fallback title, so a rename survives even
// regenerating the first answer.
const firstText = "Armá un presupuesto de limpieza de oficina";
const opening = [{ id: "m1", role: "user" as const, parts: [{ type: "text" as const, text: firstText }] }];
assert.equal(needsModelTitle(opening, fallbackConversationTitle(firstText)), true);
assert.equal(needsModelTitle(opening, "Oficina de Ana"), false);
assert.equal(needsModelTitle([...opening, { id: "a1", role: "assistant", parts: [] }], fallbackConversationTitle(firstText)), false);
assert.match(read("lib/agent/turn.ts"), /needsTitle: needsModelTitle\(messages, conversationTitle\)/);

// --- Background turns (feature 77): the turn does not depend on the browser
// connection. The model gets the route's own controller (Stop arrives through
// the database), a copy of the stream is drained server-side so onEnd saves
// the answer, and the conversation is taken before its messages are touched.
const chatRoute = read("app/api/agent/chat/route.ts");
assert.doesNotMatch(chatRoute, /abortSignal: request\.signal/);
assert.match(chatRoute, /abortSignal: controller\.signal/);
assert.match(chatRoute, /consumeSseStream:/);
assert.match(chatRoute, /after\(async \(\) => \{\s*await drained;/);
assert.match(chatRoute, /endActiveTurn\(body\.id, finishedTurnId\)/);
// Push (feature 78): only when the browser left before the end, never after
// a Stop, and after the conversation is released (tapping opens it ready).
assert.match(chatRoute, /watchClientDisconnect\(createUIMessageStreamResponse\(/);
assert.match(chatRoute, /\(viewerAway \|\| clientLeft\(\) \|\| request\.signal\.aborted\) && !controller\.signal\.aborted/);
// The phone that switches apps does not always close the connection: the
// page reports it with sendBeacon, read before the conversation is released.
assert.ok(chatRoute.indexOf("isViewerAway(") < chatRoute.indexOf("endActiveTurn(body.id, finishedTurnId)"));
assert.match(read("components/agent/hooks/use-agent-chat.ts"), /useTurnPresence\(chat\.id, busy\)/);
assert.ok(chatRoute.indexOf("endActiveTurn(body.id, finishedTurnId)") < chatRoute.indexOf("notifyTurnFinished("));
const preparedTurn = read("lib/agent/turn.ts");
assert.ok(preparedTurn.indexOf("beginActiveTurn(") < preparedTurn.indexOf("saveUserMessage("));
assert.ok(preparedTurn.indexOf("beginActiveTurn(") < preparedTurn.indexOf("discardMessagesAfter("));
const agentChatHook = read("components/agent/hooks/use-agent-chat.ts");
assert.match(agentChatHook, /useBackgroundTurn\(/);
assert.match(agentChatHook, /stopTurnAction\(\{ conversationId, turnId \}\)/);

// --- The other fixes, at their call sites: the draft card lists only quoted
// sources, and the Sheet reads check the admin session first.
assert.match(read("lib/agent/tools/email.ts"), /sources: selectQuotedSources\(sources, check\.quotedAmounts\)/);
const conversations = read("actions/agent/conversations.ts");
["listAgentConversations = async \\(values: unknown\\)", "getAgentConversationAction = async \\(conversationId: unknown\\)"]
  .forEach((head) => assert.match(conversations, new RegExp(`${head} => \\{\\s*try \\{\\s*await requireAdminSession\\(\\);`), head));
assert.match(read("data/agent/memories.ts"), /getPromptMemories = async \(\) => \{\s*await requireAdminSession\(\);/);
