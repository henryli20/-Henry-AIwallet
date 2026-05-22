// Sepolia testnet token contracts
export const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
];

export interface TokenConfig {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
  priceUsd: number; // mock price for demo
}

// Sepolia testnet token addresses
export const DEFAULT_TOKENS: TokenConfig[] = [
  {
    address: "0x7169D38820dfd117C3FA1f22a397dFBF67Eb0BcF",
    symbol: "USDT",
    name: "Tether USD",
    decimals: 6,
    icon: "💵",
    priceUsd: 1.0,
  },
  {
    address: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    icon: "💲",
    priceUsd: 1.0,
  },
];

// Minimal ERC20 balance fetch using eth_call
export async function getTokenBalance(
  tokenAddress: string,
  walletAddress: string
): Promise<string> {
  // balanceOf(address) selector: 0x70a08231
  const data =
    "0x70a08231000000000000000000000000" + walletAddress.slice(2);

  for (const rpcUrl of [
    "https://rpc.sepolia.org",
    "https://sepolia.drpc.org",
    "https://ethereum-sepolia-rpc.publicnode.com",
  ]) {
    try {
      const res = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_call",
          params: [{ to: tokenAddress, data }, "latest"],
          id: 1,
        }),
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error.message);
      const hex = json.result as string;
      const raw = BigInt(hex);
      return (Number(raw) / 1e6).toFixed(2); // USDT/USDC have 6 decimals
    } catch {
      continue;
    }
  }
  return "0.00";
}

// Mock swap prices (for demo on testnet)
// ETH price: 2115 USD
export const SWAP_RATES: Record<string, number> = {
  "ETH-USDT": 2115,
  "ETH-USDC": 2115,
  "USDT-ETH": 1 / 2115,
  "USDC-ETH": 1 / 2115,
  "USDT-USDC": 1,
  "USDC-USDT": 1,
};

export function calculateSwapOutput(
  fromSymbol: string,
  toSymbol: string,
  amount: string
): string {
  if (!amount || parseFloat(amount) <= 0) return "0";
  const key = `${fromSymbol}-${toSymbol}`;
  const rate = SWAP_RATES[key] || 0;
  return (parseFloat(amount) * rate).toFixed(6);
}
