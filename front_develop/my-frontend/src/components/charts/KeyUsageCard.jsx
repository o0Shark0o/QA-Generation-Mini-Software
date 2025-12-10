import { useEffect, useState, useRef } from "react";

export default function KeyUsageCard({ apiKey: initialApiKey }) {
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState("");
  const [apiKey, setApiKey] = useState(() => {
    const saved = localStorage.getItem("user_api_key");
    return initialApiKey || (saved ? saved : "");
  });
  // 只有在用户明确提交或父组件传入有效 key 时才启用轮询
  const [enabled, setEnabled] = useState(() => Boolean(initialApiKey));
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  // 当父组件传入的 key 发生变化时，同步内部状态与启用状态
  useEffect(() => {
    if (initialApiKey !== undefined) {
      setApiKey(initialApiKey || "");
      setEnabled(Boolean(initialApiKey));
    }
    // 仅在 props 变更时同步
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialApiKey]);

  const fetchUsage = async () => {
    if (!apiKey || !enabled) return;
    setLoading(true);
    try {
      const form = new FormData();
      form.append("api_key", apiKey);

      const res = await fetch("http://localhost:5000/api/key-usage", {
        method: "POST",
        body: form,
      });

      // 非 2xx 作为错误处理
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data && (data.error || data.message === "error")) {
        setError(data.message || "查询失败");
        setUsage(null);
      } else {
        setError("");
        setUsage(data);
      }
    } catch (err) {
      setError("无法查询，请检查后端服务或 Key");
      setUsage(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 保存到本地，供其它页面使用（避免保存空值）
    if (apiKey && enabled) {
      localStorage.setItem("user_api_key", apiKey);
    }

    // 清理旧定时器
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // 没有启用或没有 key，不进行查询
    if (!enabled || !apiKey) return;

    // 立即查询 + 每 5s 轮询
    fetchUsage();
    timerRef.current = setInterval(fetchUsage, 5000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [apiKey, enabled]);

  const handleSubmit = (e) => {
    e.preventDefault();
    // 用户明确点击查询后，才启用轮询
    if (apiKey && apiKey.trim().length > 0) {
      setEnabled(true);
      fetchUsage();
    } else {
      setEnabled(false);
      setError("请先输入有效的 API Key");
    }
  };

  // 输入区：允许在 Monitor 页面直接输入 API Key
  if (!enabled) {
    return (
      <div className="rounded-xl bg-black/40 border border-gold/20 p-4 space-y-3">
        <div className="text-sm text-gray-300">在此输入 API Key 以查询额度：</div>
        <form className="flex items-center gap-3" onSubmit={handleSubmit}>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="在这里粘贴你的 Key"
            className="flex-1 rounded-lg bg-black/60 border border-gold/30 px-3 py-2 text-sm text-gray-100 outline-none focus:border-gold"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg font-semibold bg-gold text-black hover:opacity-90"
          >
            查询
          </button>
        </form>
        {error && (
          <div className="text-sm text-red-400 bg-red-950/40 border border-red-500/40 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
      </div>
    );
  }

  if (error && !loading && enabled) {
    return (
      <div className="rounded-xl bg-black/40 border border-red-500/40 p-4 space-y-3">
        <div className="text-red-400">{error}</div>
        <div className="flex gap-3">
          <button
            className="px-3 py-2 rounded-lg bg-gold text-black hover:opacity-90"
            onClick={() => {
              setError("");
              fetchUsage();
            }}
          >
            重试
          </button>
          <button
            className="px-3 py-2 rounded-lg bg-black/60 border border-gold/30 text-gray-200 hover:bg-black/50"
            onClick={() => {
              // 允许用户返回输入态以更换 Key
              setEnabled(false);
              setUsage(null);
              setError("");
            }}
          >
            更换 Key
          </button>
        </div>
      </div>
    );
  }

  if (!usage) {
    return (
      <div className="rounded-xl bg-black/40 border border-gold/20 p-4 text-gray-400">
        {loading ? "正在查询 Key 额度..." : "暂无数据"}
      </div>
    );
  }

  const percent = (() => {
    if (typeof usage.percentage === "number") return Math.max(0, Math.min(100, usage.percentage));
    if (usage.total_balance) {
      const p = (Number(usage.remaining_cost || 0) / Number(usage.total_balance || 1)) * 100;
      return Math.max(0, Math.min(100, p));
    }
    return 0;
  })();

  return (
    <div className="rounded-xl bg-black/40 border border-gold/20 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gold">API Key 剩余额度</h2>
        <button
          className="text-xs px-2 py-1 rounded-md bg-black/60 border border-gold/30 text-gray-200 hover:bg-black/50"
          onClick={() => {
            // 切回输入模式，允许编辑/更换 Key
            setEnabled(false);
            setError("");
          }}
        >
          更换 Key
        </button>
      </div>
      <div className="text-xs text-gray-500">当前 Key 已保存到本地，仅用于本机查询（窗口：最近 1000 小时）</div>

      {/* 外层条（带居中百分比） */}
      <div className="relative w-full bg-black/60 border border-gold/30 rounded-lg h-4 overflow-hidden">
        {/* 内层进度条 */}
        <div
          className="h-full bg-gold transition-all duration-700"
          style={{ width: `${percent}%` }}
        ></div>
        {/* 居中百分比文本 */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-white text-[10px] leading-none font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
            {`${Math.round(percent)}%`}
          </span>
        </div>
      </div>

      <div className="text-sm text-gray-300">
        剩余额度：
        <span className="text-green-400">{usage.remaining_cost}</span> / {" "}
        <span className="text-gold">{usage.total_balance}</span>
      </div>

      <div className="text-xs text-gray-500">
        已使用：{usage.used_cost}
      </div>
    </div>
  );
}
