import { useEffect, useState } from "react";
import { store } from "@/lib/event-store";

export function useStoreVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    return store.subscribe(() => setVersion((v) => v + 1));
  }, []);
  return version;
}
