import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  Users,
  ChevronRight,
  AlertCircle,
  Lock,
  Trash2,
  UserPlus,
  Import,
  LogOut,
  Check,
  DoorOpen,
} from "lucide-react";
import { toast } from "sonner";
import type { useWallet } from "@/hooks/useWallet";
import { BottomNav } from "@/components/BottomNav";

interface SettingsProps {
  wallet: ReturnType<typeof useWallet>;
}

export function SettingsPage({ wallet }: SettingsProps) {
  const navigate = useNavigate();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleLock = () => {
    wallet.lockWallet();
    toast.info("钱包已锁定");
  };

  const handleLogout = () => {
    wallet.logout();
    toast.info("已退出钱包");
    // Let App.tsx useEffect handle navigation to /
    // Do NOT navigate here to avoid double-route-flash
  };

  const handleDeleteAll = () => {
    wallet.deleteWallet();
    toast.success("所有数据已清除");
    navigate("/");
  };

  const handleRemoveAccount = (id: string) => {
    if (wallet.accounts.length <= 1) {
      toast.error("至少需要保留一个账户");
      return;
    }
    wallet.removeAccount(id);
    toast.success("账户已移除");
  };

  const activeId = wallet.activeAccount?.id || "";

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 py-6 pb-36 sm:pb-32">
      <div className="max-w-lg mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <img src="/imtoken-logo.png" alt="imToken" className="w-8 h-8 rounded-xl shadow-[0_0_10px_rgba(56,189,248,0.3)]" />
            <h1 className="text-white font-bold text-xl">设置</h1>
          </div>
          <button
            onClick={handleLock}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#2A3650] transition-colors text-[#94A3B8] text-xs"
          >
            <Lock className="w-3.5 h-3.5" />
            锁定
          </button>
        </div>

        {/* ── Accounts Section ── */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[#94A3B8] text-sm font-medium uppercase tracking-wider">
              账户管理 ({wallet.accounts.length})
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => navigate("/create")}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 transition-colors text-[#38BDF8] text-xs"
              >
                <UserPlus className="w-3 h-3" />
                新建
              </button>
              <button
                onClick={() => navigate("/import")}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#818CF8]/10 hover:bg-[#818CF8]/20 transition-colors text-[#818CF8] text-xs"
              >
                <Import className="w-3 h-3" />
                导入
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {wallet.accounts.map((acc) => {
              const isActive = acc.id === activeId;
              return (
                <div
                  key={acc.id}
                  className={`glass-card p-3 flex items-center gap-3 ${
                    isActive ? "border-[#38BDF8]/40" : ""
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isActive
                        ? "bg-gradient-to-br from-[#38BDF8] to-[#818CF8]"
                        : "bg-[#1E293B]"
                    }`}
                  >
                    <Users
                      className={`w-4 h-4 ${isActive ? "text-white" : "text-[#475569]"}`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white text-sm font-medium">
                        {acc.name}
                      </span>
                      {isActive && (
                        <span className="flex items-center gap-0.5 text-[#34D399] text-xs">
                          <Check className="w-3 h-3" />
                          当前
                        </span>
                      )}
                    </div>
                    <p className="text-[#475569] text-xs eth-address break-all">
                      {acc.address.slice(0, 8)}...{acc.address.slice(-6)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {!isActive && (
                      <button
                        onClick={() => {
                          wallet.switchAccount(acc.id);
                          toast.success(`已切换到 ${acc.name}`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 transition-colors text-[#38BDF8] text-xs"
                      >
                        切换
                      </button>
                    )}
                    {wallet.accounts.length > 1 && (
                      <button
                        onClick={() => handleRemoveAccount(acc.id)}
                        className="p-1.5 rounded-lg hover:bg-[#EF4444]/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[#EF4444]" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Menu Section ── */}
        <div className="mb-6">
          <h2 className="text-[#94A3B8] text-sm font-medium uppercase tracking-wider mb-3">
            功能
          </h2>
          <div className="space-y-2">
            <button
              onClick={() => navigate("/whitelist")}
              className="w-full glass-card p-4 flex items-center gap-3 hover:border-[#2A3650] transition-all text-left"
            >
              <div className="w-10 h-10 rounded-xl bg-[#34D399]/10 flex items-center justify-center flex-shrink-0">
                <Shield className="w-5 h-5 text-[#34D399]" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white text-sm font-medium">白名单</h3>
                <p className="text-[#64748B] text-xs">管理可信地址，转账时快速选择</p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#475569] flex-shrink-0" />
            </button>
          </div>
        </div>

        {/* ── Session ── */}
        <div className="mb-6">
          <h2 className="text-[#94A3B8] text-sm font-medium uppercase tracking-wider mb-3">
            会话
          </h2>
          <button
            onClick={handleLogout}
            className="w-full glass-card p-4 flex items-center gap-3 hover:border-[#FBBF24]/30 transition-all text-left border-[#FBBF24]/10"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FBBF24]/10 flex items-center justify-center flex-shrink-0">
              <DoorOpen className="w-5 h-5 text-[#FBBF24]" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[#FBBF24] text-sm font-medium">退出钱包</h3>
              <p className="text-[#64748B] text-xs">返回首页，数据保留在本地</p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#475569] flex-shrink-0" />
          </button>
        </div>

        {/* ── Danger Zone ── */}
        <div>
          <h2 className="text-[#EF4444]/60 text-sm font-medium uppercase tracking-wider mb-3">
            危险区域
          </h2>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full glass-card p-4 flex items-center gap-3 hover:border-[#EF4444]/30 transition-all text-left border-[#EF4444]/10"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EF4444]/10 flex items-center justify-center flex-shrink-0">
              <LogOut className="w-5 h-5 text-[#EF4444]" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[#EF4444] text-sm font-medium">清除所有数据</h3>
              <p className="text-[#64748B] text-xs">删除钱包、账户、交易记录、NFT 和白名单</p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#475569] flex-shrink-0" />
          </button>
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowDeleteConfirm(false)} />
          <div className="relative glass-card rounded-2xl p-6 w-full max-w-sm">
            <AlertCircle className="w-10 h-10 text-[#EF4444] mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">清除所有数据</h2>
            <p className="text-[#94A3B8] text-sm mb-6">
              此操作将删除所有本地存储的数据，包括所有账户、交易记录、NFT 和白名单。请确保已备份所有助记词！
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(false)} className="glow-btn-secondary flex-1 py-3">取消</button>
              <button onClick={handleDeleteAll} className="flex-1 py-3 rounded-xl bg-[#EF4444] text-white font-semibold hover:bg-[#DC2626] transition-colors">确认删除</button>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
