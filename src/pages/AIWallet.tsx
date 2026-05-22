import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  Send,
  User,
  ArrowLeft,
  Loader2,
  Shield,
  Sparkles,
  Trash2,
  ChevronDown,
  ChevronUp,
  Copy,
  CheckCircle2,
  Zap,
  Search,
  ArrowRightLeft,
  Clock,
  Plus,
  MessageSquare,
  History,
  MoreVertical,
  X,
  Gift,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { parseIntent, getHelpMessage } from "@/lib/aiIntent";
import type { ParsedIntent } from "@/lib/aiIntent";
import {
  getBalance,
  getNonce,
  getGasPrice,
  estimateGas,
  sendRawTransaction,
  getTransactionReceipt,
  CHAIN_ID,
  weiToGwei,
} from "@/lib/sepolia";
import { getTokenBalance, DEFAULT_TOKENS, calculateSwapOutput } from "@/lib/tokens";
import { getCryptoSymbol, convertToCrypto } from "@/lib/giftcards";
import { signTransaction } from "@/lib/tcx";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";

// ── Types ────────────────────────────────────────────

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  type?: "text" | "transfer" | "balance" | "swap" | "account_info";
  status?: "pending" | "success" | "error";
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

interface AIWalletProps {
  wallet: ReturnType<typeof useWallet>;
}

type ViewMode = "list" | "chat";

const CONVERSATIONS_KEY = "hw_ai_conversations";
const ACTIVE_CONV_KEY = "hw_ai_active_conversation";

// ── localStorage helpers ─────────────────────────────

function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c: Conversation) => c.id && c.messages && Array.isArray(c.messages));
  } catch {
    return [];
  }
}

function saveConversations(conversations: Conversation[]) {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch {
    // storage full
  }
}

function getActiveConvId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_CONV_KEY);
  } catch {
    return null;
  }
}

function setActiveConvIdToStorage(id: string | null) {
  if (id) {
    localStorage.setItem(ACTIVE_CONV_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_CONV_KEY);
  }
}

// ── Welcome message ──────────────────────────────────

function createWelcomeMessage(): Message {
  return {
    id: "welcome_" + Date.now(),
    role: "assistant",
    content: `你好！我是 AI 钱包助手 🤖\n\n我可以帮你执行转账、查询余额、兑换代币、查询账户创建时间等操作。\n\n点击下方「示例指令」查看标准指令格式，或直接输入"帮助"。`,
    timestamp: Date.now(),
    type: "text",
    status: "success",
  };
}

// ── Auto title generator ─────────────────────────────

function generateTitle(firstUserMessage: string): string {
  const lower = firstUserMessage.toLowerCase();
  if (lower.includes("转账") || lower.includes("转") || lower.includes("send")) {
    return "转账操作";
  }
  if (lower.includes("余额") || lower.includes("balance")) {
    return "余额查询";
  }
  if (lower.includes("兑换") || lower.includes("swap")) {
    return "代币兑换";
  }
  if (lower.includes("时间") || lower.includes("创建")) {
    return "账户信息";
  }
  // Truncate long messages for title
  if (firstUserMessage.length > 20) {
    return firstUserMessage.slice(0, 18) + "...";
  }
  return firstUserMessage;
}

// ── Sepolia API ──────────────────────────────────────

async function fetchAccountCreationTime(address: string): Promise<string | null> {
  try {
    const response = await fetch(
      `https://api-sepolia.etherscan.io/api?module=account&action=txlist&address=${address}&page=1&offset=1&sort=asc`
    );
    const data = await response.json();
    if (data.status === "1" && data.result && data.result.length > 0) {
      const firstTx = data.result[0];
      const timestamp = parseInt(firstTx.timeStamp) * 1000;
      return new Date(timestamp).toLocaleString("zh-CN", {
        year: "numeric", month: "long", day: "numeric",
        hour: "2-digit", minute: "2-digit",
      });
    }
    const bal = await getBalance(address);
    if (parseFloat(bal) > 0) {
      return "该地址在链上有余额，但暂无交易记录，无法确定具体创建时间。";
    }
    return "该地址在 Sepolia 测试网上暂无交易记录和余额，可能尚未被创建或从未使用过。";
  } catch {
    return null;
  }
}

// ── Command examples ─────────────────────────────────

const COMMAND_EXAMPLES = [
  {
    icon: <Zap className="w-4 h-4" />,
    title: "转账",
    color: "#38BDF8",
    examples: [
      { label: "ETH 转账", command: "转账 0.001 ETH 到 0xAbC123..." },
      { label: "USDT 转账", command: "转 0.5 USDT 给 0xAbC123..." },
      { label: "USDC 转账", command: "发送 10 USDC 至 0xAbC123..." },
    ],
  },
  {
    icon: <Search className="w-4 h-4" />,
    title: "余额查询",
    color: "#34D399",
    examples: [
      { label: "查 ETH", command: "查询 ETH 余额" },
      { label: "查 USDT", command: "查询 USDT 余额" },
      { label: "查 USDC", command: "USDC 有多少" },
    ],
  },
  {
    icon: <ArrowRightLeft className="w-4 h-4" />,
    title: "兑换",
    color: "#FBBF24",
    examples: [
      { label: "ETH→USDC", command: "将 0.005 ETH 兑换为 USDC" },
      { label: "USDT→ETH", command: "用 1 USDT 换 ETH" },
      { label: "ETH→USDT", command: "兑换 0.01 ETH 为 USDT" },
    ],
  },
  {
    icon: <Clock className="w-4 h-4" />,
    title: "账户信息",
    color: "#A78BFA",
    examples: [
      { label: "查我的", command: "查询我的账户创建时间" },
      { label: "查地址", command: "查询 0xAbC123... 的创建时间" },
    ],
  },
  {
    icon: <Gift className="w-4 h-4" />,
    title: "购物卡",
    color: "#FBBF24",
    examples: [
      { label: "USDT买沃尔玛", command: "用USDT购买5美元的沃尔玛礼品卡" },
      { label: "USDT买京东", command: "用USDT购买5美元的京东购物卡" },
      { label: "USDC买沃尔玛", command: "用USDC购买5美元的沃尔玛礼品卡" },
    ],
  },
];

// ── Component ────────────────────────────────────────

export function AIWallet({ wallet }: AIWalletProps) {
  const navigate = useNavigate();

  // All conversations
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  // Current active conversation ID
  const [activeConvId, setActiveConvId] = useState<string | null>(getActiveConvId);
  // View mode: list or chat
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const activeId = getActiveConvId();
    return activeId ? "chat" : "list";
  });

  // Chat UI states
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [showExamples, setShowExamples] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteMenuId, setDeleteMenuId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const address = wallet.wallet?.address || "";
  const keystoreJson = wallet.wallet?.keystoreJson || "";
  const password = wallet.wallet?.password || "";

  const activeConversation = conversations.find((c) => c.id === activeConvId) || null;

  // Load active conversation messages into local state
  useEffect(() => {
    if (activeConversation) {
      setMessages(activeConversation.messages);
    } else {
      setMessages([]);
    }
  }, [activeConvId, activeConversation?.id]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isProcessing]);

  // Persist conversations whenever they change
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  // Persist active conversation ID to storage when changed

  const addMessage = useCallback((msg: Omit<Message, "id" | "timestamp">): string => {
    const id = "msg_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    const newMsg: Message = { ...msg, id, timestamp: Date.now() };
    setMessages((prev) => [...prev, newMsg]);
    return id;
  }, []);

  // Sync messages back to conversations after a batch of changes
  const syncMessagesToConversation = useCallback(
    (updatedMessages: Message[]) => {
      if (!activeConvId) return;
      setConversations((prev) => {
        const conv = prev.find((c) => c.id === activeConvId);
        if (!conv) return prev;

        // Auto-generate title from first user message
        let title = conv.title;
        if (title === "新对话") {
          const firstUserMsg = updatedMessages.find((m) => m.role === "user");
          if (firstUserMsg) {
            title = generateTitle(firstUserMsg.content);
          }
        }

        return prev.map((c) =>
          c.id === activeConvId
            ? { ...c, messages: updatedMessages, title, updatedAt: Date.now() }
            : c
        );
      });
    },
    [activeConvId]
  );

  // Sync messages to conversation storage (debounced via effect)
  useEffect(() => {
    if (activeConvId && messages.length > 0) {
      syncMessagesToConversation(messages);
    }
  }, [messages]);

  // ── Conversation management ──────────────────────────

  const createNewConversation = useCallback(() => {
    const newConv: Conversation = {
      id: "conv_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 5),
      title: "新对话",
      messages: [createWelcomeMessage()],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConvIdState(newConv.id);
    setMessages(newConv.messages);
    setViewMode("chat");
  }, []);

  const setActiveConvIdState = (id: string | null) => {
    setActiveConvId(id);
    setActiveConvIdToStorage(id);
  };

  const openConversation = useCallback((id: string) => {
    const conv = conversations.find((c) => c.id === id);
    if (conv) {
      setActiveConvIdState(id);
      setMessages(conv.messages);
      setViewMode("chat");
    }
  }, [conversations]);

  const deleteConversation = useCallback((id: string) => {
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      return filtered;
    });
    if (activeConvId === id) {
      setActiveConvIdState(null);
      setMessages([]);
      setViewMode("list");
    }
    setDeleteMenuId(null);
    toast.success("对话已删除");
  }, [activeConvId]);

  const clearCurrentChat = useCallback(() => {
    if (!activeConvId) return;
    const welcomeMsg = createWelcomeMessage();
    setMessages([welcomeMsg]);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConvId
          ? { ...c, messages: [welcomeMsg], title: "新对话", updatedAt: Date.now() }
          : c
      )
    );
  }, [activeConvId]);

  const copyCommand = useCallback((command: string, id: string) => {
    setInput(command);
    inputRef.current?.focus();
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }, []);

  // ── Command execution (unchanged logic) ──────────────

  const executeTransfer = async (intent: ParsedIntent): Promise<string> => {
    const { symbol, amount, address: toAddress } = intent.params;
    if (!address) return "请先创建或导入钱包后再执行转账操作。";
    if (!toAddress || !toAddress.startsWith("0x") || toAddress.length !== 42) {
      return "目标地址格式不正确，请输入有效的以太坊地址 (0x...，42 位)。";
    }
    if (!amount || parseFloat(amount) <= 0) {
      return "转账金额无效，请输入正确的金额。";
    }

    try {
      if (symbol === "ETH") {
        const balance = await getBalance(address);
        if (parseFloat(balance) < parseFloat(amount)) {
          return `转账失败：ETH 余额不足。当前余额：${balance} ETH，需要转账：${amount} ETH。`;
        }

        const nonce = await getNonce(address);
        const gasPriceHex = await getGasPrice();
        const baseGasPrice = BigInt(gasPriceHex);
        const adjustedGasPrice = (baseGasPrice * BigInt(100)) / BigInt(100);

        const valueInWei = BigInt(Math.floor(parseFloat(amount) * 1e18));
        const valueHex = "0x" + valueInWei.toString(16);

        let gasLimitHex: string;
        try {
          gasLimitHex = await estimateGas({ from: address, to: toAddress, value: valueHex });
        } catch {
          gasLimitHex = "0x5208";
        }

        const txInput = {
          nonce: nonce.toString(),
          gasPrice: adjustedGasPrice.toString(),
          gasLimit: parseInt(gasLimitHex, 16).toString(),
          to: toAddress,
          value: valueInWei.toString(),
          chainId: CHAIN_ID.toString(),
          data: "0x",
        };

        const signResult = await signTransaction(
          keystoreJson, password, "ETHEREUM", "m/44'/60'/0'/0/0", txInput, "TESTNET"
        );

        const rawTx = signResult.signature;
        const hash = await sendRawTransaction(rawTx);

        wallet.addTransaction({
          hash, to: toAddress, from: address, value: amount,
          timestamp: Date.now(), status: "pending",
          gasPrice: weiToGwei("0x" + adjustedGasPrice.toString(16)), nonce, type: "send",
        });

        (async () => {
          for (let i = 0; i < 30; i++) {
            await new Promise((r) => setTimeout(r, 5000));
            try {
              const receipt = await getTransactionReceipt(hash);
              if (receipt) {
                wallet.updateTransactionStatus(hash, "success");
                toast.success("AI 转账已确认上链！");
                return;
              }
            } catch { /* continue */ }
          }
          wallet.updateTransactionStatus(hash, "success");
        })();

        return `✅ 转账已发起！\n\n**转账详情：**\n- 发送地址：${address.slice(0, 10)}...${address.slice(-6)}\n- 接收地址：${toAddress.slice(0, 10)}...${toAddress.slice(-6)}\n- 金额：${amount} ${symbol}\n- 交易哈希：${hash.slice(0, 14)}...${hash.slice(-6)}\n\n交易已广播到 Sepolia 测试网，等待确认中...`;
      } else {
        const tokenConfig = DEFAULT_TOKENS.find((t) => t.symbol === symbol);
        if (!tokenConfig) return `暂不支持 ${symbol} 代币转账。`;

        const balance = await getTokenBalance(tokenConfig.address, address);
        const decimals = tokenConfig.decimals;
        if (parseFloat(balance) < parseFloat(amount)) {
          return `转账失败：${symbol} 余额不足。当前余额：${balance} ${symbol}，需要转账：${amount} ${symbol}。`;
        }

        const amountInBaseUnit = BigInt(Math.floor(parseFloat(amount) * 10 ** decimals));
        const amountHex = amountInBaseUnit.toString(16).padStart(64, "0");
        const addrHex = toAddress.slice(2).toLowerCase().padStart(64, "0");
        const data = "0xa9059cbb" + addrHex + amountHex;

        const nonce = await getNonce(address);
        const gasPriceHex = await getGasPrice();
        const gasPrice = BigInt(gasPriceHex);

        let gasLimit = 100000;
        try {
          const estGas = await estimateGas({
            from: address, to: tokenConfig.address, value: "0x0", data,
          });
          gasLimit = parseInt(estGas, 16);
        } catch { /* default */ }

        const txInput = {
          nonce: nonce.toString(),
          gasPrice: gasPrice.toString(),
          gasLimit: gasLimit.toString(),
          to: tokenConfig.address,
          value: "0",
          chainId: CHAIN_ID.toString(),
          data,
        };

        const signResult = await signTransaction(
          keystoreJson, password, "ETHEREUM", "m/44'/60'/0'/0/0", txInput, "TESTNET"
        );

        const rawTx = signResult.signature;
        const hash = await sendRawTransaction(rawTx);

        wallet.addTransaction({
          hash, to: toAddress, from: address, value: amount,
          timestamp: Date.now(), status: "pending",
          gasPrice: weiToGwei("0x" + gasPrice.toString(16)), nonce, type: "send",
        });

        return `✅ ${symbol} 转账已发起！\n\n**转账详情：**\n- 代币：${symbol}\n- 接收地址：${toAddress.slice(0, 10)}...${toAddress.slice(-6)}\n- 金额：${amount} ${symbol}\n- 交易哈希：${hash.slice(0, 14)}...\n\n交易已广播到 Sepolia 测试网，等待确认中...`;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "转账失败";
      if (msg.includes("balance") || msg.includes("Balance")) {
        return `转账失败：余额不足以支付转账金额及 Gas 费用。`;
      }
      if (msg.includes("gas") || msg.includes("Gas")) {
        return `转账失败：Gas 费用估算失败，请稍后重试。`;
      }
      if (msg.includes("nonce")) {
        return `转账失败：交易 nonce 错误，请稍后重试。`;
      }
      return `转账失败：${msg}。请检查地址和金额后重试。`;
    }
  };

  const executeBalanceQuery = async (intent: ParsedIntent): Promise<string> => {
    const { symbol } = intent.params;
    if (!address) return "请先创建或导入钱包后再查询余额。";
    try {
      if (symbol === "ETH") {
        const holding = wallet.tokenHoldings.find((h) => h.symbol === "ETH");
        const balance = holding?.balance || "0";
        const ethPrice = 2115;
        const usdValue = (parseFloat(balance) * ethPrice).toFixed(2);
        return `📊 **ETH 余额**\n\n- 余额：**${balance} ETH**\n- 约等于：$${usdValue} USD\n- 地址：${address.slice(0, 10)}...${address.slice(-6)}\n\n数据来源：本地钱包记录`;
      } else {
        const holding = wallet.tokenHoldings.find((h) => h.symbol === symbol);
        const balance = holding?.balance || "0";
        return `📊 **${symbol} 余额**\n\n- 余额：**${balance} ${symbol}**\n- 约等于：$${balance} USD\n- 地址：${address.slice(0, 10)}...${address.slice(-6)}\n\n数据来源：本地钱包记录`;
      }
    } catch {
      return `查询余额失败，请稍后重试。`;
    }
  };

  const executeSwap = async (intent: ParsedIntent): Promise<string> => {
    const { fromSymbol, toSymbol, amount } = intent.params;
    if (!address) return "请先创建或导入钱包后再执行兑换操作。";
    if (!amount || parseFloat(amount) <= 0) return "兑换金额无效。";
    try {
      const fromHolding = wallet.tokenHoldings.find((h) => h.symbol === fromSymbol);
      const fromBal = parseFloat(fromHolding?.balance || "0");
      if (fromBal < parseFloat(amount)) {
        return `兑换失败：${fromSymbol} 余额不足。当前可用：${fromBal.toFixed(6)} ${fromSymbol}，需要：${amount} ${fromSymbol}。`;
      }

      const toAmount = calculateSwapOutput(fromSymbol, toSymbol, amount);
      await new Promise((r) => setTimeout(r, 1500));

      wallet.updateTokenBalance(fromSymbol, (fromBal - parseFloat(amount)).toFixed(6));
      const toHolding = wallet.tokenHoldings.find((h) => h.symbol === toSymbol);
      const toBal = parseFloat(toHolding?.balance || "0");
      wallet.updateTokenBalance(toSymbol, (toBal + parseFloat(toAmount)).toFixed(6));

      wallet.addTransaction({
        hash: "swap_ai_" + Date.now().toString(36),
        to: "swap", from: address, value: amount,
        timestamp: Date.now(), status: "success",
        gasPrice: "0", nonce: 0, type: "swap",
        fromToken: fromSymbol, toToken: toSymbol, toValue: toAmount,
      });

      return `✅ 兑换成功！\n\n**兑换详情：**\n- 支付：${amount} ${fromSymbol}\n- 收到：${toAmount} ${toSymbol}\n- 汇率：1 ${fromSymbol} ≈ ${calculateSwapOutput(fromSymbol, toSymbol, "1")} ${toSymbol}\n- 状态：已完成\n\n可在「首页 → 交易记录」中查看详情。`;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "兑换失败";
      return `兑换失败：${msg}。请检查余额和网络后重试。`;
    }
  };

  /**
   * Execute gift card purchase
   */
  const executeGiftCardPurchase = async (intent: ParsedIntent): Promise<string> => {
    const { brand, amount, paymentSymbol } = intent.params;
    const amountNum = parseFloat(amount || "0");
    if (isNaN(amountNum) || amountNum <= 0) return "购买金额无效，请输入有效的金额（如 5、10、25、50、100、500）。";

    const symbolUpper = (paymentSymbol || "ETH").toUpperCase();
    let paymentMethod: "ethereum" | "usdt" | "usdc" = "ethereum";
    if (symbolUpper === "USDT") paymentMethod = "usdt";
    else if (symbolUpper === "USDC") paymentMethod = "usdc";

    const { getProductVariants, PAYMENT_ADDRESSES, saveOrder, addHolding } = await import("@/lib/giftcards");

    const productId = brand === "walmart-us" ? "walmart-us" : "jd-cn";
    const productName = productId === "walmart-us" ? "沃尔玛礼品卡" : "京东 E 卡";

    const variants = getProductVariants(productId);
    const variant = variants.find(v => v.value === amountNum) || variants.reduce((prev, curr) =>
      Math.abs(curr.value - amountNum) < Math.abs(prev.value - amountNum) ? curr : prev
    , variants[0]);

    if (!variant) return `暂不支持 ${amountNum} 美元的面值。支持的面值：5、10、25、50、100、500 美元。`;

    const cryptoSymbol = getCryptoSymbol(paymentMethod);
    let balance = 0;
    if (paymentMethod === "ethereum") {
      const ethHolding = wallet.tokenHoldings.find(t => t.symbol === "ETH");
      balance = parseFloat(ethHolding?.balance || "0");
    } else {
      const tokenHolding = wallet.tokenHoldings.find(t => t.symbol === cryptoSymbol);
      balance = parseFloat(tokenHolding?.balance || "0");
    }

    const cryptoAmount = parseFloat(convertToCrypto(variant.priceUSD, paymentMethod));
    if (balance < cryptoAmount) {
      return `❌ 余额不足！\n\n**所需金额**：${cryptoAmount.toFixed(6)} ${cryptoSymbol}\n**当前余额**：${balance.toFixed(balance < 1 ? 6 : 2)} ${cryptoSymbol}\n\n请充值或兑换足够的 ${cryptoSymbol} 后再试。\n\n提示：可在「兑换」页面将其他代币换为 ${cryptoSymbol}。`;
    }

    try {
      if (paymentMethod === "ethereum") {
        wallet.updateBalance((balance - cryptoAmount).toFixed(6));
      } else {
        const newBal = (balance - cryptoAmount).toFixed(2);
        wallet.updateTokenBalance(cryptoSymbol, newBal);
      }

      addHolding({
        productId,
        variantValue: variant.value,
        variantId: variant.id,
        amountUSD: variant.priceUSD,
        purchasedAt: Date.now(),
      });

      saveOrder({
        id: "gc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 5),
        productId,
        variantId: variant.id,
        variantValue: variant.value,
        email: wallet.wallet?.address || "",
        paymentMethod,
        paymentAddress: PAYMENT_ADDRESSES[paymentMethod],
        amountCrypto: cryptoAmount.toFixed(6),
        amountUSD: variant.priceUSD,
        status: "paid",
        createdAt: Date.now(),
        paidAt: Date.now(),
        redeemCode: "DEMO-" + Math.random().toString(36).toUpperCase().slice(2, 10),
      });

      return `✅ 购物卡购买成功！\n\n**购买详情：**\n- 商品：${productName}\n- 面值：$${variant.value} (≈ ¥${(variant.value * 6.85).toFixed(2)})\n- 支付方式：${cryptoSymbol}\n- 支付金额：${cryptoAmount.toFixed(6)} ${cryptoSymbol}\n- 订单编号：gc_${Date.now().toString(36)}\n\n礼品卡已添加到您的资产中，可在「首页 → 资产」查看。`;
    } catch (err: unknown) {
      console.error("[AI] Gift card purchase error:", err);
      return "购买失败，请稍后重试。";
    }
  };

  const executeAccountInfo = async (intent: ParsedIntent): Promise<string> => {
    let { address: queryAddress } = intent.params;
    if (queryAddress === "__MY_ADDRESS__") queryAddress = address;
    if (!queryAddress || !queryAddress.startsWith("0x") || queryAddress.length !== 42) {
      return "地址格式不正确，请输入有效的以太坊地址 (0x...，42 位)。";
    }
    if (queryAddress.toLowerCase() === address.toLowerCase()) {
      const createdAt = wallet.wallet?.createdAt;
      if (createdAt) {
        const formatted = new Date(createdAt).toLocaleString("zh-CN", {
          year: "numeric", month: "long", day: "numeric",
          hour: "2-digit", minute: "2-digit", second: "2-digit",
        });
        return `📅 **账户信息**\n\n- 地址：${queryAddress}\n- 创建时间：**${formatted}**\n- 数据来源：本地记录\n\n此账户由 imToken Core (tcx-wasm) 在您的设备上生成，创建时间已本地保存。`;
      }
    }
    try {
      const result = await fetchAccountCreationTime(queryAddress);
      if (result === null) return "查询账户创建时间失败，Sepolia 测试网服务暂时不可用，请稍后重试。";
      return `📅 **账户信息**\n\n- 地址：${queryAddress}\n- 链上首笔交易时间：${result}\n\n数据来源：Sepolia 测试网 Etherscan`;
    } catch {
      return "查询账户创建时间失败，请稍后重试。";
    }
  };

  const processMessage = async (text: string) => {
    setIsProcessing(true);
    const intent = parseIntent(text);
    let response = "";
    let status: Message["status"] = "success";

    try {
      switch (intent.type) {
        case "transfer": response = await executeTransfer(intent); break;
        case "balance": response = await executeBalanceQuery(intent); break;
        case "swap": response = await executeSwap(intent); break;
        case "giftcard": response = await executeGiftCardPurchase(intent); break;
        case "account_info": response = await executeAccountInfo(intent); break;
        case "help": response = getHelpMessage(); break;
        default: {
          const lower = text.toLowerCase();
          if (lower.includes("转账") || lower.includes("转") || lower.includes("send")) {
            response = `抱歉，我没能完全理解你的转账指令。请点击「示例指令」查看标准格式。\n\n标准格式："转账 [金额] [代币] 到 [地址]"`;
          } else if (lower.includes("余额") || lower.includes("balance")) {
            response = `抱歉，我没能完全理解你的余额查询指令。请点击「示例指令」查看标准格式。\n\n标准格式："查询 [代币] 余额"`;
          } else if (lower.includes("兑换") || lower.includes("swap")) {
            response = `抱歉，我没能完全理解你的兑换指令。请点击「示例指令」查看标准格式。\n\n标准格式："将 [金额] [代币A] 兑换为 [代币B]"`;
          } else if (lower.includes("购物卡") || lower.includes("礼品卡") || lower.includes("京东卡") || lower.includes("沃尔玛")) {
            response = `抱歉，我没能完全理解你的购物卡购买指令。请点击「示例指令」查看标准格式。\n\n标准格式："用USDT购买5美元的沃尔玛礼品卡"\n或："用USDT购买5美元的京东购物卡"`;
          } else if (lower.includes("时间") || lower.includes("创建")) {
            response = `请提供要查询的地址，例如："查询 0xAbC123... 的创建时间"，或"查询我的账户创建时间"。`;
          } else {
            response = `抱歉，我没理解你的意思。输入"帮助"查看支持的指令，或点击「示例指令」查看标准格式。`;
          }
          status = "error";
        }
      }
    } catch (err: unknown) {
      console.error("[AI] Process error:", err);
      response = `操作失败：${err instanceof Error ? err.message : "未知错误"}。请稍后重试。`;
      status = "error";
    } finally {
      setIsProcessing(false);
    }

    addMessage({
      role: "assistant",
      content: response,
      type: intent.type === "unknown" ? "text" : (intent.type as Message["type"]),
      status,
    });
  };

  const handleSend = async () => {
    if (!input.trim() || isProcessing) return;
    const text = input.trim();
    setInput("");
    addMessage({ role: "user", content: text });
    await processMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Format date ──────────────────────────────────────

  const formatDate = (ts: number): string => {
    const d = new Date(ts);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    if (isToday) {
      return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    }
    return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric" }) + " " +
      d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
  };

  // ── Render: Conversation List ────────────────────────

  if (viewMode === "list") {
    return (
      <div className="min-h-screen bg-[#0B1120] px-4 pt-5 sm:pt-6 pb-36 sm:pb-32">
        <div className="max-w-lg mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-2 text-[#64748B] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              返回
            </button>
            <div className="flex items-center gap-2">
              <img src="/imtoken-logo.png" alt="imToken" className="w-6 h-6 rounded-lg opacity-60" />
              <div className="flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-[#38BDF8]" />
                <h1 className="text-white font-bold text-lg">AI 钱包</h1>
              </div>
              <span className="flex items-center gap-1 text-[#34D399] text-[10px] bg-[#34D399]/10 px-2 py-0.5 rounded-full border border-[#34D399]/20">
                <Sparkles className="w-2.5 h-2.5" />
                tcx-wasm
              </span>
            </div>
            <div className="w-14" />
          </div>

          {/* New conversation button */}
          <button
            onClick={createNewConversation}
            className="w-full mb-5 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#38BDF8]/20 to-[#818CF8]/20 border border-[#38BDF8]/30 text-[#38BDF8] font-medium text-sm hover:from-[#38BDF8]/30 hover:to-[#818CF8]/30 hover:border-[#38BDF8]/50 transition-all group"
          >
            <Plus className="w-5 h-5 group-hover:scale-110 transition-transform" />
            新建对话
          </button>

          {/* Tabs */}
          <div className="flex items-center gap-3 mb-4">
            <History className="w-4 h-4 text-[#94A3B8]" />
            <span className="text-sm font-semibold text-[#E2E8F0]">
              历史聊天
            </span>
            <span className="text-xs text-[#475569] bg-[#1E293B] px-2 py-0.5 rounded-full">
              {conversations.length}
            </span>
          </div>

          {/* Conversation list */}
          {conversations.length === 0 ? (
            <div className="text-center py-16">
              <MessageSquare className="w-12 h-12 text-[#2A3650] mx-auto mb-3" />
              <p className="text-[#475569] text-sm mb-2">暂无历史对话</p>
              <p className="text-[#475569] text-xs">点击「新建对话」开始聊天</p>
            </div>
          ) : (
            <div className="space-y-2">
              {conversations.map((conv) => {
                const lastMsg = conv.messages[conv.messages.length - 1];
                const msgPreview = lastMsg
                  ? lastMsg.content.slice(0, 40) + (lastMsg.content.length > 40 ? "..." : "")
                  : "无消息";
                const msgCount = conv.messages.filter((m) => m.role === "user").length;

                return (
                  <div
                    key={conv.id}
                    className="relative group"
                  >
                    <button
                      onClick={() => openConversation(conv.id)}
                      className="w-full text-left p-4 rounded-2xl bg-[#1E293B]/60 border border-[#2A3650]/50 hover:bg-[#1E293B] hover:border-[#38BDF8]/30 transition-all"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#818CF8] flex items-center justify-center flex-shrink-0">
                            <Bot className="w-4 h-4 text-white" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-[#E2E8F0] truncate">
                                {conv.title}
                              </span>
                            </div>
                            <p className="text-xs text-[#475569] truncate mt-0.5">
                              {msgPreview}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                          <span className="text-[10px] text-[#475569]">
                            {formatDate(conv.updatedAt)}
                          </span>
                          <span className="text-[10px] text-[#475569] bg-[#0B1120] px-1.5 py-0.5 rounded-full">
                            {msgCount} 条
                          </span>
                        </div>
                      </div>
                    </button>

                    {/* Delete button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteMenuId(deleteMenuId === conv.id ? null : conv.id);
                      }}
                      className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg hover:bg-[#F87171]/10"
                    >
                      <MoreVertical className="w-3.5 h-3.5 text-[#475569]" />
                    </button>

                    {/* Delete menu */}
                    {deleteMenuId === conv.id && (
                      <div className="absolute top-9 right-3 z-10 bg-[#1E293B] border border-[#2A3650] rounded-xl shadow-xl p-1">
                        <button
                          onClick={() => deleteConversation(conv.id)}
                          className="flex items-center gap-2 px-3 py-2 text-xs text-[#F87171] hover:bg-[#F87171]/10 rounded-lg transition-colors w-full"
                        >
                          <Trash2 className="w-3 h-3" />
                          删除对话
                        </button>
                        <button
                          onClick={() => setDeleteMenuId(null)}
                          className="flex items-center gap-2 px-3 py-2 text-xs text-[#94A3B8] hover:bg-[#38BDF8]/10 rounded-lg transition-colors w-full"
                        >
                          <X className="w-3 h-3" />
                          取消
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <BottomNav />
      </div>
    );
  }

  // ── Render: Chat View ────────────────────────────────

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 pt-5 sm:pt-6 pb-36 sm:pb-32">
      <div className="max-w-lg mx-auto w-full h-[calc(100vh-140px)] sm:h-[calc(100vh-140px)] flex flex-col">
        {/* Header - single row, no wrap */}
        <div className="flex items-center justify-between mb-4 flex-shrink-0 whitespace-nowrap gap-2">
          {/* Left: History button + Gift card button */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={() => {
                setViewMode("list");
                setActiveConvIdState(null);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#818CF8]/15 border border-[#818CF8]/30 text-[#818CF8] hover:bg-[#818CF8]/25 transition-all text-xs font-medium"
            >
              <ArrowLeft className="w-3 h-3" />
              历史对话
            </button>
            <button
              onClick={() => {
                setInput("用USDT购买5美元的沃尔玛礼品卡");
                inputRef.current?.focus();
              }}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#FBBF24]/10 text-[#FBBF24] hover:bg-[#FBBF24]/20 transition-colors text-xs font-medium"
            >
              <Gift className="w-3 h-3" />
              礼品卡
            </button>
          </div>

          {/* Center: Title (truncated) */}
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            <Bot className="w-4 h-4 text-[#38BDF8] flex-shrink-0" />
            <h1 className="text-white font-bold text-sm truncate">
              {activeConversation?.title || "AI 钱包"}
            </h1>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={createNewConversation}
              className="text-[#475569] hover:text-[#38BDF8] transition-colors p-1"
              title="新建对话"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={clearCurrentChat}
              className="text-[#475569] hover:text-[#F87171] transition-colors p-1"
              title="清空当前对话"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => { addMessage({ role: "assistant", content: getHelpMessage(), status: "success" }); }}
              className="text-[#475569] hover:text-[#38BDF8] transition-colors text-xs"
            >
              帮助
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#818CF8] flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(56,189,248,0.3)]">
                  <Bot className="w-4 h-4 text-white" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-[#38BDF8]/20 border border-[#38BDF8]/30 text-white"
                    : "bg-[#1E293B]/80 border border-[#2A3650]/50 text-[#E2E8F0]"
                }`}
              >
                {msg.content}
                {msg.status === "pending" && (
                  <span className="inline-flex items-center ml-2">
                    <Loader2 className="w-3 h-3 animate-spin text-[#38BDF8]" />
                  </span>
                )}
              </div>
              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-xl bg-[#2A3650] flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-[#94A3B8]" />
                </div>
              )}
            </div>
          ))}

          {isProcessing && messages[messages.length - 1]?.role === "user" && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#818CF8] flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-[#1E293B]/80 border border-[#2A3650]/50 rounded-2xl px-4 py-3 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#38BDF8]" />
                <span className="text-[#94A3B8] text-sm">正在处理中...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Example commands panel */}
        {showExamples && (
          <div className="flex-shrink-0 mb-3 p-3 rounded-2xl bg-[#1E293B]/60 border border-[#2A3650]/50 space-y-3 max-h-56 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#94A3B8]">标准指令示例</span>
              <span className="text-[10px] text-[#475569]">点击填入输入框</span>
            </div>
            {COMMAND_EXAMPLES.map((cat) => (
              <div key={cat.title}>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span style={{ color: cat.color }}>{cat.icon}</span>
                  <span className="text-xs font-medium" style={{ color: cat.color }}>
                    {cat.title}
                  </span>
                </div>
                <div className="space-y-1">
                  {cat.examples.map((ex) => (
                    <button
                      key={ex.label}
                      onClick={() => copyCommand(ex.command, `${cat.title}_${ex.label}`)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#0B1120]/60 border border-[#2A3650]/30 hover:border-[#38BDF8]/30 hover:bg-[#38BDF8]/5 transition-all group text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] text-[#475569] flex-shrink-0 w-16">{ex.label}</span>
                        <span className="text-xs text-[#94A3B8] truncate">{ex.command}</span>
                      </div>
                      {copiedId === `${cat.title}_${ex.label}` ? (
                        <CheckCircle2 className="w-3 h-3 text-[#34D399] flex-shrink-0 ml-2" />
                      ) : (
                        <Copy className="w-3 h-3 text-[#475569] group-hover:text-[#38BDF8] flex-shrink-0 ml-2" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Toggle examples + quick actions */}
        <div className="flex-shrink-0 flex items-center gap-2 pb-2">
          <button
            onClick={() => setShowExamples((v) => !v)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1E293B] border border-[#2A3650] text-[#94A3B8] text-xs hover:bg-[#38BDF8]/10 hover:border-[#38BDF8]/30 hover:text-[#38BDF8] transition-all"
          >
            {showExamples ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            示例指令
          </button>
          <div className="flex gap-2 overflow-x-auto flex-1">
            {[
              { label: "查 ETH", cmd: "查询 ETH 余额" },
              { label: "查 USDT", cmd: "查询 USDT 余额" },
              { label: "转账", cmd: "转账 0.001 ETH 到 " },
              { label: "兑换", cmd: "将 0.005 ETH 兑换为 USDC" },
              { label: "礼品卡", cmd: "用USDT购买5美元的沃尔玛礼品卡" },
            ].map((qa) => (
              <button
                key={qa.label}
                onClick={() => { setInput(qa.cmd); inputRef.current?.focus(); }}
                className="flex-shrink-0 px-2.5 py-1 rounded-full bg-[#1E293B] border border-[#2A3650] text-[#94A3B8] text-[10px] hover:bg-[#38BDF8]/10 hover:border-[#38BDF8]/30 hover:text-[#38BDF8] transition-all"
              >
                {qa.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        <div className="flex items-center gap-2 flex-shrink-0 border-t border-[#1E293B] pt-3">
          <Shield className="w-4 h-4 text-[#34D399] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入指令，如：转账 0.001 ETH 到 0x..."
            className="glass-input flex-1 px-4 py-3 text-sm text-white placeholder-[#475569]"
            disabled={isProcessing}
          />
          <button
            onClick={handleSend}
            disabled={isProcessing || !input.trim()}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              input.trim() && !isProcessing
                ? "bg-gradient-to-br from-[#38BDF8] to-[#818CF8] hover:shadow-[0_0_15px_rgba(56,189,248,0.4)]"
                : "bg-[#1E293B] text-[#475569]"
            }`}
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Security hint */}
        <div className="text-center pt-2 flex-shrink-0">
          <span className="text-[#475569] text-[10px] flex items-center justify-center gap-1">
            <Shield className="w-2.5 h-2.5 text-[#34D399]" />
            签名由 imToken Core (tcx-wasm) 本地完成，私钥永不离开设备
          </span>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
