import { deletePushSubscription, savePushSubscription } from "@/actions/push/subscriptions";
import ValidationError from "@/instances/validation-error";

const WRITE_ERROR = "No se pudo completar la acción";

// La suscripción del aparato (PushSubscription.toJSON()). Un { error } se
// lanza para que el interruptor lo muestre.
export const savePushSubscriptionAction = async (subscription: PushSubscriptionJSON) => {
  const result = await savePushSubscription(subscription);
  if (!result.success) throw new ValidationError(result.error ?? WRITE_ERROR);
  return result.sent ?? 0;
};

export const deletePushSubscriptionAction = async (endpoint: string) => {
  const result = await deletePushSubscription(endpoint);
  if (!result.success) throw new ValidationError(result.error ?? WRITE_ERROR);
};
