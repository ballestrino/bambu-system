"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { deletePushSubscriptionAction, savePushSubscriptionAction } from "@/components/push/actions/push.action";

// checking: se está leyendo. install: iPhone en Safari, los avisos solo
// funcionan en la app agregada a la pantalla de inicio.
export type PushState = "checking" | "unconfigured" | "unsupported" | "install" | "denied" | "off" | "on";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const SERVICE_WORKER_URL = "/sw.js";

const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

// Lo que se sabe sin preguntarle al service worker; null = hay que preguntar.
const environmentState = (): PushState | null => {
  if (typeof window === "undefined") return "checking";
  if (!PUBLIC_KEY) return "unconfigured";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return isIos() && !isStandalone() ? "install" : "unsupported";
  }
  if (Notification.permission === "denied") return "denied";
  return null;
};

// La clave pública VAPID viene en base64url; PushManager la pide en bytes.
const toKeyBytes = (base64Url: string) => {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
};

const errorMessage = (error: unknown, fallback: string) => (error instanceof Error && error.message ? error.message : fallback);

// Avisos de este aparato: registra el service worker y sabe si ya aceptó.
// Activar pide el permiso (tiene que ser al tocar algo: iOS no deja pedirlo
// solo) y guarda la suscripción en el servidor, que manda uno de prueba.
export const usePushNotifications = () => {
  const [state, setState] = useState<PushState>(() => environmentState() ?? "checking");
  const [busy, setBusy] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (environmentState() !== null) return;
    let alive = true;
    navigator.serviceWorker
      .register(SERVICE_WORKER_URL)
      .then(async (registration) => {
        registrationRef.current = registration;
        const subscription = await registration.pushManager.getSubscription();
        if (alive) setState(subscription ? "on" : "off");
      })
      .catch(() => {
        if (alive) setState("unsupported");
      });
    return () => {
      alive = false;
    };
  }, []);

  const enable = async () => {
    const registration = registrationRef.current;
    if (!registration || !PUBLIC_KEY || busy) return;
    setBusy(true);
    let subscription: PushSubscription | null = null;
    try {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: toKeyBytes(PUBLIC_KEY),
      });
      await savePushSubscriptionAction(subscription.toJSON());
      setState("on");
    } catch (error) {
      // Sin guardar en el servidor, la suscripción del aparato no sirve.
      await subscription?.unsubscribe().catch(() => undefined);
      if (Notification.permission === "denied") setState("denied");
      else if (Notification.permission === "default") setState("off");
      else toast.error(errorMessage(error, "No se pudieron activar los avisos"));
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    const registration = registrationRef.current;
    if (!registration || busy) return;
    setBusy(true);
    try {
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await deletePushSubscriptionAction(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setState("off");
    } catch (error) {
      toast.error(errorMessage(error, "No se pudieron desactivar los avisos"));
    } finally {
      setBusy(false);
    }
  };

  return { state, busy, enable, disable };
};
