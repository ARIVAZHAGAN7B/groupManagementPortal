import { useEffect, useEffectEvent } from "react";
import { subscribeRealtime } from "../lib/realtime";

export const useRealtimeEvents = (eventNames, handler) => {
  const onEvent = useEffectEvent((payload) => {
    handler?.(payload);
  });
  const eventKey = (Array.isArray(eventNames) ? eventNames : [eventNames])
    .filter(Boolean)
    .join("\0");

  useEffect(() => {
    if (!eventKey) return undefined;

    const events = eventKey.split("\0");
    const unsubscribers = events.map((eventName) =>
      subscribeRealtime(eventName, (payload) => {
        onEvent(payload);
      })
    );

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe?.());
    };
  }, [eventKey]);
};
