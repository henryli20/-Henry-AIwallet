import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Edit2,
  Trash2,
  X,
  Shield,
  AlertCircle,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { toast } from "sonner";
import { useWhitelist } from "@/hooks/useWhitelist";

export function WhitelistPage() {
  const navigate = useNavigate();
  const { list, add, update, remove } = useWhitelist();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const resetForm = () => {
    setAddress("");
    setName("");
    setNote("");
    setError("");
    setEditingId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const handleOpenEdit = (entry: { id: string; address: string; name: string; note: string }) => {
    setEditingId(entry.id);
    setAddress(entry.address);
    setName(entry.name);
    setNote(entry.note);
    setError("");
    setShowForm(true);
  };

  const validateAddress = (addr: string): boolean => {
    return addr.startsWith("0x") && addr.length === 42;
  };

  const handleSubmit = () => {
    setError("");

    if (!address.trim()) {
      setError("请输入地址");
      return;
    }
    if (!validateAddress(address.trim())) {
      setError("请输入有效的以太坊地址 (0x... 共 42 位)");
      return;
    }
    if (!name.trim()) {
      setError("请输入名称");
      return;
    }

    if (editingId) {
      update(editingId, address.trim(), name.trim(), note.trim());
      toast.success("地址已更新");
    } else {
      add(address.trim(), name.trim(), note.trim());
      toast.success("地址已添加");
    }

    setShowForm(false);
    resetForm();
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`确定要删除 "${name}" 吗？`)) {
      remove(id);
      toast.success("地址已删除");
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 py-6 pb-36 sm:pb-32">
      <div className="max-w-lg mx-auto w-full">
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
            <Shield className="w-4 h-4 text-[#38BDF8]" />
            <h1 className="text-white font-bold text-lg">白名单</h1>
          </div>
          <button
            onClick={handleOpenAdd}
            className="p-2 rounded-xl bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 transition-colors"
          >
            <Plus className="w-4 h-4 text-[#38BDF8]" />
          </button>
        </div>

        {/* Description */}
        <div className="p-4 rounded-xl bg-[#38BDF8]/5 border border-[#38BDF8]/20 mb-6">
          <p className="text-[#94A3B8] text-sm">
            白名单中的地址在发送交易时会被高亮显示，帮助你避免发送到错误地址。
          </p>
        </div>

        {/* Add/Edit Form Modal */}
        {showForm && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowForm(false)} />
            <div className="relative glass-card rounded-2xl p-6 w-full max-w-md">
              <button
                onClick={() => setShowForm(false)}
                className="absolute top-4 right-4 text-[#475569] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="text-xl font-bold text-white mb-4">
                {editingId ? "编辑地址" : "添加地址"}
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-[#94A3B8] text-sm mb-2">地址</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="0x..."
                    className="glass-input w-full px-4 py-3"
                    spellCheck={false}
                  />
                </div>
                <div>
                  <label className="block text-[#94A3B8] text-sm mb-2">名称</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="例如: 我的交易所账户"
                    className="glass-input w-full px-4 py-3"
                  />
                </div>
                <div>
                  <label className="block text-[#94A3B8] text-sm mb-2">备注</label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="可选备注..."
                    className="glass-input w-full px-4 py-3 h-20 resize-none"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-[#EF4444] text-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <button onClick={handleSubmit} className="glow-btn-primary w-full py-3">
                  {editingId ? "保存" : "添加"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* List */}
        {list.length === 0 ? (
          <div className="text-center py-16">
            <Shield className="w-16 h-16 text-[#475569] mx-auto mb-4 opacity-30" />
            <p className="text-[#475569] text-sm">白名单为空</p>
            <p className="text-[#475569] text-xs mt-1">添加可信地址，转账时快速选择</p>
          </div>
        ) : (
          <div className="space-y-3">
            {list.map((entry) => (
              <div
                key={entry.id}
                className="glass-card p-4 flex items-start gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-[#34D399]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Shield className="w-5 h-5 text-[#34D399]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white text-sm font-medium">{entry.name}</h3>
                  <p className="text-[#64748B] text-xs eth-address break-all">
                    {entry.address}
                  </p>
                  {entry.note && (
                    <p className="text-[#475569] text-xs mt-1">{entry.note}</p>
                  )}
                  <p className="text-[#475569] text-xs mt-1">
                    {new Date(entry.createdAt).toLocaleDateString("zh-CN")}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => handleOpenEdit(entry)}
                    className="p-2 rounded-lg hover:bg-[#1E293B] transition-colors"
                  >
                    <Edit2 className="w-4 h-4 text-[#64748B]" />
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id, entry.name)}
                    className="p-2 rounded-lg hover:bg-[#1E293B] transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-[#EF4444]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
