import { useState, useEffect, useCallback } from "react";
import { getTokenBalance, DEFAULT_TOKENS } from "@/lib/tokens";

export interface TokenBalance {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  icon: string;
  priceUsd: number;
  valueUsd: string;
}

export function useTokens(walletAddress: string | null) {
  const [balances, setBalances] = useState<TokenBalance[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchBalances = useCallback(async () => {
    if (!walletAddress) return;
    setLoading(true);
    try {
      const results = await Promise.all(
        DEFAULT_TOKENS.map(async (token) => {
          const balance = await getTokenBalance(token.address, walletAddress);
          return {
            address: token.address,
            symbol: token.symbol,
            name: token.name,
            decimals: token.decimals,
            balance,
            icon: token.icon,
            priceUsd: token.priceUsd,
            valueUsd: (parseFloat(balance) * token.priceUsd).toFixed(2),
          };
        })
      );
      setBalances(results);
    } catch (err) {
      console.error("[HW] Token fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    fetchBalances();
    const interval = setInterval(fetchBalances, 60000);
    return () => clearInterval(interval);
  }, [fetchBalances]);

  return { balances, loading, refresh: fetchBalances };
}
