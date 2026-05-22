// tcx-wasm wrapper for imToken Core wallet operations
// CRITICAL findings from reading types.rs:
// - CreateKeystoreParam: {password?, mnemonic?, network?, entropy?, prf_key?, user_id?, credential_id?, rp_id?}
// - DeriveAccountsParam: {keystoreJson?, key?, prf_key?, derivations: [{chain?, derivationPath, chainId?, network?, segWit?, curve?, contractCode?}]}
// - SignTxParam: {keystoreJson?, key?, prf_key?, chain?, derivationPath?, network?, segWit?, chainId?, input}
// All fields are Option<String> EXCEPT derivations (Vec) and input (Value)
import init, {
  create_keystore as wasmCreateKeystore,
  derive_accounts as wasmDeriveAccounts,
  sign_tx as wasmSignTx,
  export_mnemonic as wasmExportMnemonic,
  cache_keystore,
  clear_cached_keystore,
} from "@consenlabs/tcx-wasm";

let initialized = false;

export async function initTcx() {
  if (initialized) return;
  await init();
  initialized = true;
}

export interface AccountResponse {
  address: string;
  chain: string;
  derivationPath: string;
  extPubKey: string;
  publicKey: string;
}

export interface SignTxResult {
  signature: string;
  txHash: string;
}

/**
 * Create a keystore from mnemonic + password.
 * Uses CreateKeystoreParam: {password?, mnemonic?, network?}
 * Returns: keystore JSON string on success, or {"err": "..."} on failure
 */
export async function createKeystore(
  password: string,
  mnemonic: string,
  network: "MAINNET" | "TESTNET" = "TESTNET"
): Promise<string> {
  await initTcx();

  const param = { password, mnemonic, network };
  console.log("[HW] create_keystore param:", JSON.stringify(param));

  const result = wasmCreateKeystore(JSON.stringify(param));
  console.log("[HW] create_keystore result length:", result.length);
  console.log("[HW] create_keystore result preview:", result.slice(0, 200));

  // Check if result is an error object
  if (result.startsWith('{"err"')) {
    let errMsg: string;
    try {
      errMsg = JSON.parse(result).err;
    } catch {
      errMsg = result;
    }
    console.error("[HW] create_keystore returned error:", errMsg);
    throw new Error(`创建密钥库失败: ${errMsg}`);
  }

  return result;
}

/**
 * Derive accounts from a keystore.
 * Returns a DIRECT ARRAY: [{address, chain, derivationPath, extPubKey, publicKey}]
 */
export async function deriveAccount(
  keystoreJson: string,
  key: string,
  chain: string = "ETHEREUM",
  derivationPath: string = "m/44'/60'/0'/0/0",
  chainId: string = "11155111",
  network: "MAINNET" | "TESTNET" = "TESTNET"
): Promise<AccountResponse[]> {
  await initTcx();

  const param = {
    keystoreJson,
    key,
    derivations: [
      {
        chain,
        derivationPath,
        chainId,
        network,
        segWit: "",
      },
    ],
  };

  console.log("[HW] derive_accounts param:", JSON.stringify(param, null, 2));

  const result = wasmDeriveAccounts(JSON.stringify(param));
  console.log("[HW] derive_accounts result preview:", result.slice(0, 300));

  // Check for error
  if (result.startsWith('{"err"')) {
    let errMsg: string;
    try {
      errMsg = JSON.parse(result).err;
    } catch {
      errMsg = result;
    }
    console.error("[HW] derive_accounts returned error:", errMsg);
    throw new Error(`派生地址失败: ${errMsg}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(result);
  } catch {
    throw new Error(`derive_accounts 返回了无效 JSON: ${result.slice(0, 200)}`);
  }

  if (Array.isArray(parsed)) {
    console.log("[HW] derive_accounts returned", parsed.length, "accounts");
    if (parsed.length > 0) {
      console.log("[HW] first account:", JSON.stringify(parsed[0]));
    }
    return parsed as AccountResponse[];
  }

  throw new Error(
    `Unexpected derive_accounts response: ${JSON.stringify(parsed).slice(0, 200)}`
  );
}

/**
 * Sign a transaction locally using tcx-wasm.
 */
export async function signTransaction(
  keystoreJson: string,
  key: string,
  chain: string,
  derivationPath: string,
  input: {
    nonce: string;
    gasPrice: string;
    gasLimit: string;
    to: string;
    value: string;
    chainId: string;
    data?: string;
  },
  network: string = "TESTNET"
): Promise<SignTxResult> {
  await initTcx();

  const param = {
    keystoreJson,
    key,
    chain,
    derivationPath,
    network,
    segWit: "",
    input,
  };

  console.log("[HW] sign_tx param input:", JSON.stringify(input));

  const result = wasmSignTx(JSON.stringify(param));
  console.log("[HW] sign_tx result preview:", result.slice(0, 300));

  if (result.startsWith('{"err"')) {
    let errMsg: string;
    try {
      errMsg = JSON.parse(result).err;
    } catch {
      errMsg = result;
    }
    throw new Error(`签名失败: ${errMsg}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(result);
  } catch {
    throw new Error(`sign_tx 返回了无效 JSON: ${result.slice(0, 200)}`);
  }

  return parsed as SignTxResult;
}

/**
 * Export mnemonic from keystore.
 */
export async function exportMnemonic(
  keystoreJson: string,
  key: string
): Promise<{ mnemonic: string }> {
  await initTcx();
  const result = wasmExportMnemonic(JSON.stringify({ keystoreJson, key }));

  if (result.startsWith('{"err"')) {
    const errMsg = JSON.parse(result).err;
    throw new Error(`导出助记词失败: ${errMsg}`);
  }

  return JSON.parse(result) as { mnemonic: string };
}

export function cacheKeystore(keystoreJson: string) {
  cache_keystore(keystoreJson);
}

export function clearCachedKeystore() {
  clear_cached_keystore();
}
