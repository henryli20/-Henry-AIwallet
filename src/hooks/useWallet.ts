import { useState, useEffect, useCallback, useRef } from "react";
import { loadHoldings, getTotalGiftCardValueUSD } from "@/lib/giftcards";
import { getTokenBalance } from "@/lib/tokens";

export interface Account {
  id: string;
  name: string;
  address: string;
  keystoreJson: string;
  password: string;
  createdAt: number;
}

export interface TokenHolding {
  symbol: string;
  balance: string;
}

export interface AppState {
  appPassword: string;
  accounts: Account[];
  activeAccountId: string;
  isLocked: boolean;
  isLoggedOut: boolean;
  tokenHoldings: TokenHolding[];
}

export interface TransactionRecord {
  hash: string;
  to: string;
  from: string;
  value: string;
  timestamp: number;
  status: "pending" | "success" | "failed";
  gasPrice: string;
  nonce: number;
  type: "send" | "swap";
  fromToken?: string;
  toToken?: string;
  toValue?: string;
}

const APP_KEY = "hw_app_state";
const TXS_KEY = "hw_transactions";

function loadAppState(): AppState | null {
  try {
    const raw = localStorage.getItem(APP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Migration: add tokenHoldings if missing
    if (!parsed.tokenHoldings) parsed.tokenHoldings = [];
    return parsed;
  } catch {
    return null;
  }
}

function saveAppState(state: AppState) {
  localStorage.setItem(APP_KEY, JSON.stringify(state));
}

function clearAllData() {
  localStorage.removeItem(APP_KEY);
  localStorage.removeItem(TXS_KEY);
}

function loadTransactions(): TransactionRecord[] {
  try {
    const raw = localStorage.getItem(TXS_KEY);
    if (!raw) return [];
    const txs = JSON.parse(raw);
    // Migration: add type if missing
    return txs.map((t: TransactionRecord) => ({
      ...t,
      type: t.type || "send",
    }));
  } catch {
    return [];
  }
}

function saveTransactions(txs: TransactionRecord[]) {
  localStorage.setItem(TXS_KEY, JSON.stringify(txs));
}

export function useWallet() {
  const [appState, setAppState] = useState<AppState | null>(loadAppState);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(loadTransactions);
  // Use useRef for timer to avoid re-renders and infinite loops
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivity = useRef<number>(Date.now());

  const LOCK_TIMEOUT = 10 * 60 * 1000;

  const activeAccount = appState?.accounts.find(
    (a) => a.id === appState.activeAccountId
  ) || appState?.accounts[0] || null;

  const isInitialized = !!appState;
  const isLocked = appState?.isLocked ?? false;
  const isLoggedOut = appState?.isLoggedOut ?? false;

  const tokenHoldings = appState?.tokenHoldings ?? [];
  const giftCardHoldings = loadHoldings();
  const giftCardTotalUSD = getTotalGiftCardValueUSD();

  // ── Auto-lock (fixed: useRef instead of useState to prevent infinite loops) ──

  const resetLockTimer = useCallback(() => {
    lastActivity.current = Date.now();
    // Clear existing timer via ref (no state update = no re-render)
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
    if (appState && !appState.isLocked && !appState.isLoggedOut) {
      lockTimerRef.current = setTimeout(() => {
        setAppState((prev) => (prev ? { ...prev, isLocked: true } : prev));
      }, LOCK_TIMEOUT);
    }
  }, [appState]);

  useEffect(() => {
    const events = ["click", "keydown", "touchstart"];
    // Debounced activity handler to avoid excessive calls
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const handleActivity = () => {
      lastActivity.current = Date.now();
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => resetLockTimer(), 100);
    };
    events.forEach((e) => window.addEventListener(e, handleActivity));
    return () => {
      events.forEach((e) => window.removeEventListener(e, handleActivity));
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [resetLockTimer]);

  useEffect(() => {
    if (appState && !appState.isLocked && !appState.isLoggedOut) resetLockTimer();
    return () => {
      if (lockTimerRef.current) {
        clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }
    };
  }, [appState?.isLocked, appState?.isLoggedOut]);

  useEffect(() => { if (appState) saveAppState(appState); }, [appState]);

  // ── Setup ──────────────────────────────────────────

  const setupApp = useCallback(
    (appPassword: string, name: string, keystoreJson: string, address: string, accountPassword: string) => {
      const newAccount: Account = {
        id: "acc_" + Date.now().toString(36),
        name,
        address,
        keystoreJson,
        password: accountPassword,
        createdAt: Date.now(),
      };
      const state: AppState = {
        appPassword,
        accounts: [newAccount],
        activeAccountId: newAccount.id,
        isLocked: false,
        isLoggedOut: false,
        tokenHoldings: [
          { symbol: "ETH", balance: "1.250000" },
          { symbol: "USDT", balance: "0.00" },
          { symbol: "USDC", balance: "0.00" },
        ],
      };
      saveAppState(state);
      setAppState(state);
      resetLockTimer();
    },
    [resetLockTimer]
  );

  // ── Add account ────────────────────────────────────

  const addAccount = useCallback(
    (name: string, keystoreJson: string, address: string, accountPassword: string) => {
      setAppState((prev) => {
        if (!prev) return prev;
        const newAccount: Account = {
          id: "acc_" + Date.now().toString(36),
          name,
          address,
          keystoreJson,
          password: accountPassword,
          createdAt: Date.now(),
        };
        return { ...prev, accounts: [...prev.accounts, newAccount], activeAccountId: newAccount.id, isLoggedOut: false };
      });
      resetLockTimer();
    },
    [resetLockTimer]
  );

  // ── Account ops ────────────────────────────────────

  const switchAccount = useCallback((accountId: string) => {
    setAppState((prev) => prev ? { ...prev, activeAccountId: accountId, isLoggedOut: false } : prev);
  }, []);

  const removeAccount = useCallback((accountId: string) => {
    setAppState((prev) => {
      if (!prev) return prev;
      const remaining = prev.accounts.filter((a) => a.id !== accountId);
      if (remaining.length === 0) { clearAllData(); return null; }
      return {
        ...prev,
        accounts: remaining,
        activeAccountId: prev.activeAccountId === accountId ? remaining[0].id : prev.activeAccountId,
      };
    });
  }, []);

  // ── Lock / Unlock / Logout ─────────────────────────

  const lockWallet = useCallback(() => {
    setAppState((prev) => prev ? { ...prev, isLocked: true } : prev);
  }, []);

  const unlockWallet = useCallback(
    (appPassword: string): boolean => {
      if (!appState || appState.appPassword !== appPassword) return false;
      setAppState((prev) => prev ? { ...prev, isLocked: false, isLoggedOut: false } : prev);
      resetLockTimer();
      return true;
    },
    [appState, resetLockTimer]
  );

  const logout = useCallback(() => {
    setAppState((prev) => prev ? { ...prev, isLoggedOut: true, isLocked: false } : prev);
  }, []);

  const deleteWallet = useCallback(() => {
    clearAllData();
    setAppState(null);
    setTransactions([]);
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, []);

  // ── Token balance refresh ──────────────────────────

  const refreshTokenBalances = useCallback(async (address: string) => {
    try {
      const usdtAddress = "0x6175a8471C2122f7785f645828422426dF766e97";
      const usdcAddress = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238";
      const [usdtBal, usdcBal] = await Promise.all([
        getTokenBalance(usdtAddress, address),
        getTokenBalance(usdcAddress, address),
      ]);
      setAppState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          tokenHoldings: [
            { ...prev.tokenHoldings[0] }, // ETH - keep as is, will be refreshed by getBalance
            { ...prev.tokenHoldings[1], balance: usdtBal },
            { ...prev.tokenHoldings[2], balance: usdcBal },
          ],
        };
      });
    } catch (err) {
      console.error("[Wallet] Failed to refresh token balances:", err);
    }
  }, []);

  // ── Token holdings ─────────────────────────────────

  const updateBalance = useCallback((balance: string) => {
    setAppState((prev) => prev ? { ...prev, tokenHoldings: prev.tokenHoldings.map((t) => t.symbol === "ETH" ? { ...t, balance } : t) } : prev);
  }, []);

  const updateTokenBalance = useCallback((symbol: string, balance: string) => {
    setAppState((prev) => {
      if (!prev) return prev;
      const existing = prev.tokenHoldings.find((t) => t.symbol === symbol);
      const holdings = existing
        ? prev.tokenHoldings.map((t) => (t.symbol === symbol ? { ...t, balance } : t))
        : [...prev.tokenHoldings, { symbol, balance }];
      return { ...prev, tokenHoldings: holdings };
    });
  }, []);

  // ── Transactions ───────────────────────────────────

  const addTransaction = useCallback((tx: TransactionRecord) => {
    setTransactions((prev) => { const updated = [tx, ...prev]; saveTransactions(updated); return updated; });
  }, []);

  const updateTransactionStatus = useCallback(
    (hash: string, status: "pending" | "success" | "failed") => {
      setTransactions((prev) => { const updated = prev.map((tx) => tx.hash === hash ? { ...tx, status } : tx); saveTransactions(updated); return updated; });
    },
    []
  );

  // ── Legacy compat ──────────────────────────────────

  const walletCompat = activeAccount ? {
    keystoreJson: activeAccount.keystoreJson,
    address: activeAccount.address,
    password: activeAccount.password,
    isLocked: appState?.isLocked ?? false,
    createdAt: activeAccount.createdAt,
  } : null;

  return {
    appState,
    accounts: appState?.accounts ?? [],
    activeAccount,
    wallet: walletCompat,
    transactions,
    tokenHoldings,
    giftCardHoldings,
    giftCardTotalUSD,
    setupApp,
    refreshTokenBalances,
    addAccount,
    switchAccount,
    removeAccount,
    lockWallet,
    unlockWallet,
    logout,
    deleteWallet,
    updateBalance,
    updateTokenBalance,
    addTransaction,
    updateTransactionStatus,
    resetLockTimer,
    isInitialized,
    isLocked,
    isLoggedOut,
  };
}
