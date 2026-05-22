import { useState, useCallback } from "react";

export interface Account {
  id: string;
  name: string;
  address: string;
  keystoreJson: string;
  password: string;
  createdAt: number;
}

const ACCOUNTS_KEY = "hw_accounts";
const ACTIVE_KEY = "hw_active_account";

function loadAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveAccounts(accounts: Account[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function useAccounts() {
  const [accounts, setAccounts] = useState<Account[]>(loadAccounts);
  const [activeId, setActiveId] = useState<string>(() => {
    return localStorage.getItem(ACTIVE_KEY) || "";
  });

  const activeAccount = accounts.find((a) => a.id === activeId) || accounts[0] || null;

  const addAccount = useCallback(
    (name: string, address: string, keystoreJson: string, password: string) => {
      const newAccount: Account = {
        id: "acc_" + Date.now().toString(36),
        name,
        address,
        keystoreJson,
        password,
        createdAt: Date.now(),
      };
      setAccounts((prev) => {
        const updated = [...prev, newAccount];
        saveAccounts(updated);
        return updated;
      });
      setActiveId(newAccount.id);
      localStorage.setItem(ACTIVE_KEY, newAccount.id);
      return newAccount;
    },
    []
  );

  const switchAccount = useCallback((id: string) => {
    setActiveId(id);
    localStorage.setItem(ACTIVE_KEY, id);
  }, []);

  const removeAccount = useCallback(
    (id: string) => {
      setAccounts((prev) => {
        const updated = prev.filter((a) => a.id !== id);
        saveAccounts(updated);
        return updated;
      });
      if (activeId === id) {
        const remaining = accounts.filter((a) => a.id !== id);
        const nextId = remaining[0]?.id || "";
        setActiveId(nextId);
        localStorage.setItem(ACTIVE_KEY, nextId);
      }
    },
    [activeId, accounts]
  );

  const updateAccountName = useCallback((id: string, name: string) => {
    setAccounts((prev) => {
      const updated = prev.map((a) => (a.id === id ? { ...a, name } : a));
      saveAccounts(updated);
      return updated;
    });
  }, []);

  return {
    accounts,
    activeAccount,
    activeId,
    addAccount,
    switchAccount,
    removeAccount,
    updateAccountName,
  };
}
