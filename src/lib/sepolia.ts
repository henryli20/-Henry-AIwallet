// Sepolia testnet RPC interactions
const SEPOLIA_RPC_LIST = [
  "https://rpc.sepolia.org",
  "https://sepolia.drpc.org",
  "https://ethereum-sepolia-rpc.publicnode.com",
];

const CHAIN_ID = 11155111;

interface RPCRequest {
  jsonrpc: string;
  method: string;
  params: unknown[];
  id: number;
}

interface RPCResponse<T = unknown> {
  jsonrpc: string;
  id: number;
  result?: T;
  error?: { code: number; message: string };
}

async function rpcCall<T>(method: string, params: unknown[]): Promise<T> {
  const request: RPCRequest = {
    jsonrpc: "2.0",
    method,
    params,
    id: Math.floor(Math.random() * 1000000),
  };

  let lastError: Error | null = null;

  for (const rpcUrl of SEPOLIA_RPC_LIST) {
    try {
      const response = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      const data: RPCResponse<T> = await response.json();

      if (data.error) {
        throw new Error(`RPC Error: ${data.error.message}`);
      }

      return data.result as T;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(`[HenryWallet] RPC ${rpcUrl} failed:`, lastError.message);
      continue;
    }
  }

  throw lastError || new Error("All Sepolia RPC endpoints failed");
}

export async function getBalance(address: string): Promise<string> {
  const result = await rpcCall<string>("eth_getBalance", [address, "latest"]);
  // Convert hex wei to ETH
  const wei = BigInt(result);
  const eth = Number(wei) / 1e18;
  return eth.toFixed(6);
}

export async function getNonce(address: string): Promise<number> {
  const result = await rpcCall<string>("eth_getTransactionCount", [
    address,
    "latest",
  ]);
  return parseInt(result, 16);
}

export async function getGasPrice(): Promise<string> {
  const result = await rpcCall<string>("eth_gasPrice", []);
  return result;
}

export async function estimateGas(params: {
  from: string;
  to: string;
  value: string;
  data?: string;
}): Promise<string> {
  const result = await rpcCall<string>("eth_estimateGas", [params]);
  return result;
}

export async function sendRawTransaction(
  signedTx: string
): Promise<string> {
  const result = await rpcCall<string>("eth_sendRawTransaction", [signedTx]);
  return result;
}

export async function getTransactionReceipt(
  txHash: string
): Promise<unknown> {
  return rpcCall<unknown>("eth_getTransactionReceipt", [txHash]);
}

export async function getTransactionByHash(
  txHash: string
): Promise<SepoliaTx | null> {
  return rpcCall<SepoliaTx | null>("eth_getTransactionByHash", [txHash]);
}

export interface SepoliaTx {
  hash: string;
  from: string;
  to: string;
  value: string;
  gasPrice: string;
  gas: string;
  nonce: string;
  blockHash: string | null;
  blockNumber: string | null;
  transactionIndex: string | null;
  input: string;
  status?: string;
}

export function hexToEth(hexValue: string): string {
  const wei = BigInt(hexValue);
  return (Number(wei) / 1e18).toFixed(6);
}

export function weiToGwei(hexValue: string): string {
  const wei = BigInt(hexValue);
  return (Number(wei) / 1e9).toFixed(2);
}

export { CHAIN_ID };
