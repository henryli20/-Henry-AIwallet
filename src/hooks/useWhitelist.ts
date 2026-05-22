import { useState, useCallback } from "react";

export interface WhitelistEntry {
  id: string;
  address: string;
  name: string;
  note: string;
  createdAt: number;
}

const WL_KEY = "hw_whitelist";

function loadWhitelist(): WhitelistEntry[] {
  try {
    const raw = localStorage.getItem(WL_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveWhitelist(list: WhitelistEntry[]) {
  localStorage.setItem(WL_KEY, JSON.stringify(list));
}

export function useWhitelist() {
  const [list, setList] = useState<WhitelistEntry[]>(loadWhitelist);

  const add = useCallback((address: string, name: string, note: string) => {
    const entry: WhitelistEntry = {
      id: "wl_" + Date.now().toString(36),
      address,
      name,
      note,
      createdAt: Date.now(),
    };
    setList((prev) => {
      const updated = [...prev, entry];
      saveWhitelist(updated);
      return updated;
    });
  }, []);

  const update = useCallback(
    (id: string, address: string, name: string, note: string) => {
      setList((prev) => {
        const updated = prev.map((e) =>
          e.id === id ? { ...e, address, name, note } : e
        );
        saveWhitelist(updated);
        return updated;
      });
    },
    []
  );

  const remove = useCallback((id: string) => {
    setList((prev) => {
      const updated = prev.filter((e) => e.id !== id);
      saveWhitelist(updated);
      return updated;
    });
  }, []);

  const isWhitelisted = useCallback(
    (address: string) => {
      return list.some(
        (e) => e.address.toLowerCase() === address.toLowerCase()
      );
    },
    [list]
  );

  return { list, add, update, remove, isWhitelisted };
}
