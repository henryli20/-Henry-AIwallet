// AI Intent Parser for natural language wallet commands
// Uses regex-based pattern matching to extract user intent and parameters

export type IntentType = "transfer" | "balance" | "swap" | "account_info" | "giftcard" | "help" | "unknown";

export interface ParsedIntent {
  type: IntentType;
  params: Record<string, string>;
  raw: string;
}

type CryptoSymbol = "ETH" | "USDT" | "USDC" | null;

function extractCrypto(input: string): { symbol: CryptoSymbol; keyword: string } {
  const lower = input.toLowerCase();
  if (lower.includes("ethereum") || lower.includes("以太坊")) return { symbol: "ETH", keyword: "ETH" };
  if (lower.includes("usdt")) return { symbol: "USDT", keyword: "USDT" };
  if (lower.includes("usdc")) return { symbol: "USDC", keyword: "USDC" };
  if (lower.includes("eth")) return { symbol: "ETH", keyword: "ETH" };
  return { symbol: null, keyword: "" };
}

// Extract amount from text: supports "0.001", "0,001", "1.5" etc.
function extractAmount(input: string): string {
  // Match patterns like: 0.001, 1.5, 0,005 (European comma), 1
  // Avoid matching the "0x" prefix as an amount
  const matches = input.match(/(\d[\d,]*\.?\d*|\d[\d,]*)/);
  if (!matches) return "";
  return matches[1].replace(",", ".");
}

// Extract Ethereum address from text
function extractAddress(input: string): string {
  const match = input.match(/0x[a-fA-F0-9]{40}/);
  return match ? match[0] : "";
}

// Enhanced amount extraction for transfer: finds number closest to a crypto symbol
function extractTransferAmount(input: string, symbolPos: number): string {
  // Find all numbers with their positions
  const numberRegex = /(\d[\d,]*\.?\d*|\d[\d,]*)/g;
  const numbers: { value: string; pos: number; dist: number }[] = [];
  let match;
  while ((match = numberRegex.exec(input)) !== null) {
    const dist = Math.abs(match.index - symbolPos);
    numbers.push({ value: match[1], pos: match.index, dist });
  }
  if (numbers.length === 0) return "";
  // Prefer numbers closest to the crypto symbol, but not 42-digit "amounts" (which are addresses)
  numbers.sort((a, b) => a.dist - b.dist);
  const best = numbers.find(n => n.value.length <= 20); // filter out address-like numbers
  return best ? best.value.replace(",", ".") : numbers[0].value.replace(",", ".");
}

// Transfer patterns - comprehensive support:
// "转账 0.001 ETH 到 0x..."
// "发送 0.5 USDT 至 0x..."
// "转 0.01 eth 给 0x..."
// "给 0x... 转 0.001 ETH"
// "向 0x... 发送 0.5 USDC"
// "send 0.1 ETH to 0x..."
// "transfer 0.01 eth to 0x..."
// "0x... 转 0.1 eth" (address first)
function parseTransfer(input: string): ParsedIntent | null {
  const lower = input.toLowerCase();
  const transferKeywords = ["转账", "转", "发送", "send", "转给", "发给", "transfer", "转帐"];
  const hasTransfer = transferKeywords.some(k => lower.includes(k));
  const hasAddress = extractAddress(input) !== "";

  if (!hasTransfer && !hasAddress) return null;
  // If no explicit transfer keyword but has address + crypto + amount, it might be a transfer
  if (!hasTransfer) {
    const { symbol } = extractCrypto(input);
    const amount = extractAmount(input);
    if (!symbol || !amount || !hasAddress) return null;
  }

  const { symbol, keyword } = extractCrypto(input);
  const address = extractAddress(input);
  if (!symbol || !address) return null;

  // Find position of crypto keyword for better amount extraction
  const cryptoPos = lower.indexOf(keyword.toLowerCase());
  const amount = cryptoPos >= 0
    ? extractTransferAmount(input, cryptoPos)
    : extractAmount(input);

  if (!amount) return null;

  return {
    type: "transfer",
    params: {
      symbol,
      amount,
      address,
      keyword,
    },
    raw: input,
  };
}

// Balance query patterns:
// "查询 USDT 余额"
// "ETH 余额"
// "USDC 有多少"
// "看看我的 ETH"
// "balance of USDT"
function parseBalance(input: string): ParsedIntent | null {
  const lower = input.toLowerCase();

  const balanceKeywords = ["余额", "有多少", "多少", "查询", "balance", "查", "看看"];
  const hasBalance = balanceKeywords.some(k => lower.includes(k));

  if (!hasBalance) return null;

  const { symbol, keyword } = extractCrypto(input);
  if (!symbol) return null;

  return {
    type: "balance",
    params: { symbol, keyword },
    raw: input,
  };
}

// Swap patterns:
// "将 0.005 ETH 兑换为 USDC"
// "用 0.1 eth 换 usdt"
// "swap 0.5 ETH to USDC"
// "兑换 1 USDT 为 ETH"
function parseSwap(input: string): ParsedIntent | null {
  const lower = input.toLowerCase();

  const swapKeywords = ["兑换", "换", "swap", "exchange", "convert", "换为", "换成", "转为"];
  const hasSwap = swapKeywords.some(k => lower.includes(k));

  if (!hasSwap) return null;

  // Extract two different crypto symbols
  const symbols: { sym: CryptoSymbol; pos: number }[] = [];
  const ethMatch = lower.match(/eth(?:ereum)?|以太坊/);
  const usdtMatch = lower.match(/usdt/);
  const usdcMatch = lower.match(/usdc/);

  if (ethMatch) symbols.push({ sym: "ETH", pos: ethMatch.index! });
  if (usdtMatch) symbols.push({ sym: "USDT", pos: usdtMatch.index! });
  if (usdcMatch) symbols.push({ sym: "USDC", pos: usdcMatch.index! });

  if (symbols.length < 2) return null;

  // Sort by position in text to determine from/to
  symbols.sort((a, b) => a.pos - b.pos);
  const fromSymbol = symbols[0].sym!;
  const toSymbol = symbols[1].sym!;

  // Extract amount - find number that appears before or near the from symbol
  const amount = extractAmount(input);
  if (!amount) return null;

  return {
    type: "swap",
    params: {
      fromSymbol,
      toSymbol,
      amount,
    },
    raw: input,
  };
}

// Account info patterns:
// "查询 0x... 的创建时间"
// "查询我的账户创建时间"
// "0x... 是什么时候创建的"
// "账户 0x... 的生成时间"
// "account creation time of 0x..."
function parseAccountInfo(input: string): ParsedIntent | null {
  const lower = input.toLowerCase();

  const timeKeywords = ["创建时间", "生成时间", "什么时候创建", "creation time", "created at", "生成", "创建"];
  const hasTime = timeKeywords.some(k => lower.includes(k));

  if (!hasTime) return null;

  const address = extractAddress(input);

  // Has explicit address
  if (address) {
    return {
      type: "account_info",
      params: { address },
      raw: input,
    };
  }

  // No address but "我的" / "my" / current account context
  const selfKeywords = ["我的", "my", "账户", "account", "钱包", "wallet"];
  const hasSelf = selfKeywords.some(k => lower.includes(k));

  if (hasSelf || hasTime) {
    // Mark as "my" address - will be resolved to current wallet address at execution time
    return {
      type: "account_info",
      params: { address: "__MY_ADDRESS__" },
      raw: input,
    };
  }

  return null;
}

// Gift card purchase patterns:
// "用ETH购买5美元的京东购物卡"
// "用USDT买100美元沃尔玛礼品卡"
// "购买50美元京东卡"
// "buy $50 walmart gift card with ETH"
function parseGiftCard(input: string): ParsedIntent | null {
  const lower = input.toLowerCase();

  const purchaseKeywords = ["购买", "买", "purchase", "buy", "购"];
  const hasPurchase = purchaseKeywords.some(k => lower.includes(k));

  const cardKeywords = ["购物卡", "礼品卡", "卡", "gift card"];
  const hasCard = cardKeywords.some(k => lower.includes(k));

  if (!hasPurchase && !hasCard) return null;

  // Detect brand
  let brand: string | null = null;
  if (lower.includes("京东") || lower.includes("jd")) brand = "jd-cn";
  else if (lower.includes("沃尔玛") || lower.includes("walmart")) brand = "walmart-us";
  else if (hasPurchase || hasCard) brand = "unknown"; // user mentioned buying but no brand

  if (!brand) return null;

  // Detect payment crypto
  const { symbol: paymentSymbol } = extractCrypto(input);

  // Extract amount (face value in USD)
  const amount = extractAmount(input);
  if (!amount) return null;

  return {
    type: "giftcard",
    params: {
      brand,
      amount,
      paymentSymbol: paymentSymbol || "ETH", // default to ETH
    },
    raw: input,
  };
}

// Help patterns:
function parseHelp(input: string): ParsedIntent | null {
  const lower = input.toLowerCase();
  const helpKeywords = ["帮助", "help", "怎么用", "能做什么", "功能", "指令"];
  if (helpKeywords.some(k => lower.includes(k))) {
    return { type: "help", params: {}, raw: input };
  }
  return null;
}

/**
 * Main intent parsing function.
 * Analyzes user natural language input and returns structured intent.
 */
export function parseIntent(input: string): ParsedIntent {
  if (!input || !input.trim()) {
    return { type: "unknown", params: {}, raw: input };
  }

  const trimmed = input.trim();

  // Try each parser in priority order
  const transfer = parseTransfer(trimmed);
  if (transfer) return transfer;

  const swap = parseSwap(trimmed);
  if (swap) return swap;

  const balance = parseBalance(trimmed);
  if (balance) return balance;

  const giftCard = parseGiftCard(trimmed);
  if (giftCard) return giftCard;

  const accountInfo = parseAccountInfo(trimmed);
  if (accountInfo) return accountInfo;

  const help = parseHelp(trimmed);
  if (help) return help;

  return { type: "unknown", params: {}, raw: trimmed };
}

/**
 * Get help message for the AI wallet.
 */
export function getHelpMessage(): string {
  return `我是你的 AI 钱包助手，可以通过自然语言帮你管理资产。支持的指令：

**转账**
- "转账 0.001 ETH 到 0x..."
- "转 0.5 USDT 给 0x..."
- "发送 100 USDC 至 0x..."

**余额查询**
- "查询 ETH 余额"
- "USDT 有多少"
- "查 USDC"

**兑换**
- "将 0.005 ETH 兑换为 USDC"
- "用 1 USDT 换 ETH"
- "兑换 0.01 ETH 为 USDT"

**购物卡购买**
- "用USDT购买5美元的沃尔玛礼品卡"
- "用USDT购买5美元的京东购物卡"
- "用USDC购买5美元的沃尔玛礼品卡"

**账户信息**
- "查询 0x... 的创建时间"
- "0x... 是什么时候创建的"

输入以上任意指令，我会帮你执行操作。`;
}
