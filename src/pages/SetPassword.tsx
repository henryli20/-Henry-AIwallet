import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Lock, Eye, EyeOff, Shield, AlertCircle, Loader2, UserPlus, User } from "lucide-react";
import { createKeystore, deriveAccount } from "@/lib/tcx";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";

interface SetPasswordProps {
  wallet: ReturnType<typeof useWallet>;
  onComplete: () => void;
  refreshTokenBalances?: (address: string) => Promise<void>;
}

const SESSION_MNEMONIC_KEY = "hw_mnemonic";
const SESSION_MODE_KEY = "hw_mode";
const SESSION_IS_ADD_ACCOUNT_KEY = "hw_is_add_account";

export function SetPassword({ wallet, onComplete, refreshTokenBalances }: SetPasswordProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isFirstSetup = !wallet.isInitialized;
  const isAddAccount = !isFirstSetup;

  const [appPassword, setAppPassword] = useState("");
  const [confirmAppPassword, setConfirmAppPassword] = useState("");
  const [accountName, setAccountName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState("");

  // Get mnemonic from location.state or sessionStorage
  const locationState = location.state as
    | { mnemonic: string; mode: "create" | "import" }
    | undefined;

  const mnemonic = locationState?.mnemonic || sessionStorage.getItem(SESSION_MNEMONIC_KEY) || "";
  const mode = locationState?.mode || (sessionStorage.getItem(SESSION_MODE_KEY) as "create" | "import") || "create";

  useEffect(() => {
    if (locationState?.mnemonic) {
      sessionStorage.setItem(SESSION_MNEMONIC_KEY, locationState.mnemonic);
      sessionStorage.setItem(SESSION_MODE_KEY, locationState.mode);
      sessionStorage.setItem(SESSION_IS_ADD_ACCOUNT_KEY, isAddAccount ? "1" : "0");
    }
    if (isAddAccount && !accountName) {
      setAccountName(mode === "import" ? "导入账户" : "新账户");
    }
    if (isFirstSetup && !accountName) {
      setAccountName("账户 1");
    }
  }, [locationState, isAddAccount, isFirstSetup, mode, accountName]);

  const clearSession = () => {
    sessionStorage.removeItem(SESSION_MNEMONIC_KEY);
    sessionStorage.removeItem(SESSION_MODE_KEY);
    sessionStorage.removeItem(SESSION_IS_ADD_ACCOUNT_KEY);
  };

  if (!mnemonic) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex flex-col items-center justify-center px-6">
        <AlertCircle className="w-8 h-8 text-[#FBBF24] mb-4" />
        <p className="text-[#94A3B8] mb-4">会话已过期，请重新开始</p>
        <button onClick={() => navigate(isFirstSetup ? "/" : "/settings")} className="glow-btn-primary">
          {isFirstSetup ? "返回首页" : "返回设置"}
        </button>
      </div>
    );
  }

  const handleSubmit = async () => {
    setError("");

    if (isFirstSetup) {
      if (appPassword.length < 6) { setError("应用密码至少 6 位"); return; }
      if (appPassword !== confirmAppPassword) { setError("两次密码不一致"); return; }
    } else {
      // Adding account: verify current app password
      if (!appPassword) { setError("请输入当前应用密码"); return; }
      if (wallet.appState?.appPassword !== appPassword) {
        setError("应用密码错误"); return;
      }
    }

    if (!accountName.trim()) { setError("请输入账户名称"); return; }

    setIsLoading(true);
    try {
      // Derive keystore + address
      setLoadingStep("正在生成加密密钥库...");
      console.log("[HW] createKeystore with mnemonic first word:", mnemonic.split(" ")[0]);

      const accountPassword = isFirstSetup ? appPassword : appPassword;
      const keystoreJson = await createKeystore(accountPassword, mnemonic, "TESTNET");

      setLoadingStep("正在派生以太坊地址...");
      const accounts = await deriveAccount(keystoreJson, accountPassword, "ETHEREUM");
      const address = accounts?.[0]?.address;
      console.log("[HW] Derived address:", address);

      if (!address) throw new Error("地址派生失败");

      setLoadingStep("正在保存...");

      if (isFirstSetup) {
        wallet.setupApp(appPassword, accountName.trim(), keystoreJson, address, accountPassword);
        toast.success("钱包创建成功！");
      } else {
        wallet.addAccount(accountName.trim(), keystoreJson, address, accountPassword);
        toast.success(mode === "import" ? "账户导入成功！" : "账户创建成功！");
      }

      // Refresh USDT/USDC balances from chain
      if (refreshTokenBalances) {
        await refreshTokenBalances(address);
      }

      clearSession();
      onComplete();
    } catch (err) {
      console.error("[HW] Setup error:", err);
      const message = err instanceof Error ? err.message : "操作失败";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
      setLoadingStep("");
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] px-6 py-8 flex flex-col">
      <div className="max-w-lg mx-auto w-full flex-1 flex flex-col">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[#38BDF8]/10 flex items-center justify-center mx-auto mb-4">
            {isAddAccount ? <UserPlus className="w-6 h-6 text-[#38BDF8]" /> : <Lock className="w-6 h-6 text-[#38BDF8]" />}
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            {isAddAccount ? "添加新账户" : "设置钱包密码"}
          </h1>
          <p className="text-[#94A3B8] text-sm">
            {isAddAccount
              ? "为新助记词设置账户名称，使用当前应用密码解锁"
              : "设置应用密码以管理所有账户"}
          </p>
        </div>

        <div className="glass-card p-6 mb-6 space-y-4">
          {/* Account Name */}
          <div>
            <label className="block text-[#94A3B8] text-sm mb-2">账户名称</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#475569]" />
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder={mode === "import" ? "导入账户" : "我的账户"}
                className="glass-input w-full pl-10 pr-4 py-3"
              />
            </div>
          </div>

          {/* App Password */}
          <div>
            <label className="block text-[#94A3B8] text-sm mb-2">
              {isFirstSetup ? "应用密码" : "当前应用密码"}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={appPassword}
                onChange={(e) => setAppPassword(e.target.value)}
                placeholder={isFirstSetup ? "至少 6 位，用于解锁钱包" : "输入当前应用密码"}
                className="glass-input w-full px-4 py-3 pr-12"
                disabled={isLoading}
              />
              <button onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-white" tabIndex={-1}>
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Confirm password (first setup only) */}
          {isFirstSetup && (
            <div>
              <label className="block text-[#94A3B8] text-sm mb-2">确认密码</label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmAppPassword}
                onChange={(e) => setConfirmAppPassword(e.target.value)}
                placeholder="再次输入"
                className="glass-input w-full px-4 py-3"
                onKeyDown={(e) => e.key === "Enter" && !isLoading && handleSubmit()}
              />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 text-[#EF4444] text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-[#38BDF8]/5 border border-[#38BDF8]/20 mb-6">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-[#38BDF8] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[#38BDF8] text-sm font-medium">
                {isFirstSetup ? "安全提示" : "添加账户说明"}
              </p>
              <p className="text-[#64748B] text-xs mt-1">
                {isFirstSetup
                  ? "应用密码用于解锁钱包和管理所有账户。imToken Core 采用 PBKDF2 进行 65,535 轮密钥派生。"
                  : "每个账户使用独立的助记词和密钥库，但共享同一个应用密码进行解锁。你可以在设置中随时切换账户。"}
              </p>
            </div>
          </div>
        </div>

        <button onClick={handleSubmit} disabled={isLoading} className={`glow-btn-primary w-full py-4 ${isLoading ? "opacity-80" : ""}`}>
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {loadingStep || "处理中..."}
            </span>
          ) : (
            isFirstSetup ? "创建钱包" : "添加账户"
          )}
        </button>

        {!isFirstSetup && (
          <button onClick={() => { clearSession(); navigate("/settings"); }} className="mt-3 text-[#64748B] text-sm hover:text-white transition-colors">
            取消
          </button>
        )}
      </div>
    </div>
  );
}
