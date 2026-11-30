import { z } from "zod";

// La suscripción que devuelve PushManager.subscribe() (toJSON()). El endpoint
// es del servicio de avisos (Apple, Google, Mozilla), siempre https.
export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .url()
    .max(1000)
    .refine((value) => value.startsWith("https://"), "Dirección de avisos inválida"),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export const pushEndpointSchema = pushSubscriptionSchema.shape.endpoint;
