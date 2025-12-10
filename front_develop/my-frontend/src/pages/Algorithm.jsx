import { useState, useRef } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import {
  Upload,
  Settings2,
  FileText,
  PlayCircle,
  Loader2,
  FileDown,
} from "lucide-react";

export default function Algorithm() {
  const [file, setFile] = useState(null);
  const [model, setModel] = useState("gpt-5-nano");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("https://api.chatanywhere.tech/v1");
  const [temperature, setTemperature] = useState(0.3);
  const [chunkSize, setChunkSize] = useState(800);
  const [chunkOverlap, setChunkOverlap] = useState(200);
  const [maxQuestions, setMaxQuestions] = useState(3);

  const [progress, setProgress] = useState(0);
  const [totalBlocks, setTotalBlocks] = useState(0);
  const [processedBlocks, setProcessedBlocks] = useState(0);
  const [results, setResults] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const eventSourceRef = useRef(null);

  // 导出 JSONL 文件（每行一个 JSON 对象）
  const exportJsonl = () => {
    if (!results || results.length === 0) {
      pushLog("❌ 没有可导出的结果");
      return;
    }

    // 规范化为 JSONL：{index, text, qa: {问题1, 答案1, ...}}
    const lines = results.map((blk) => {
      const obj = {
        index: blk.index,
        text: blk.text,
        qa: blk.qa,
      };
      return JSON.stringify(obj);
    });

    const blob = new Blob([lines.join("\n")], { type: "application/jsonl;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    a.href = url;
    a.download = `qa_results_${ts}.jsonl`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushLog("📥 已导出 JSONL 文件");
  };

  // 导出 Alpaca 格式的 JSONL：每个 Q/A 转成一行 {instruction, input, output}
  const exportAlpacaJsonl = () => {
    if (!results || results.length === 0) {
      pushLog("❌ 没有可导出的结果");
      return;
    }

    const lines = [];
    for (const blk of results) {
      const qa = blk.qa || {};
      const chunkText = blk.text || "";
      // 从 qa 对象中提取 问题i/答案i 键并成对输出
      const qKeys = Object.keys(qa).filter((k) => k.startsWith("问题"));
      for (const qKey of qKeys) {
        const idx = qKey.replace("问题", "");
        const aKey = "答案" + idx;
        const question = qa[qKey];
        const answer = qa[aKey];
        if (!question || !answer) continue;
        lines.push(
          JSON.stringify({
            instruction: String(question),
            input: String(chunkText),
            output: String(answer),
          })
        );
      }
    }

    if (lines.length === 0) {
      pushLog("❌ 未找到有效的 Q/A 对，无法导出 Alpaca JSONL");
      return;
    }

    const blob = new Blob([lines.join("\n")], { type: "application/jsonl;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    a.href = url;
    a.download = `qa_alpaca_${ts}.jsonl`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushLog("📥 已导出 Alpaca JSONL 文件");
  };

  // 写日志
  const pushLog = (msg) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
  };

  // 流式算法调用
  const startGenerate = async () => {
    if (!file) return pushLog("❌ 请先上传文件");
    if (!apiKey) return pushLog("❌ API Key 不能为空");

    setResults([]);
    setLogs([]);
    setProgress(0);

    const form = new FormData();
    form.append("file", file);
    form.append("api_key", apiKey);
    form.append("base_url", baseUrl);
    form.append("model", model);
    form.append("temperature", temperature);
    form.append("chunk_size", chunkSize);
    form.append("chunk_overlap", chunkOverlap);
    form.append("max_questions", maxQuestions);

    pushLog("📤 上传参数并准备切片...");
    setLoading(true);

    // POST: 初始化任务
    const resp = await fetch("http://localhost:5000/api/qa-generate-sse", {
      method: "POST",
      body: form,
    });
    const init = await resp.json();

    if (!init.total) {
      pushLog("❌ 后端初始化失败");
      setLoading(false);
      return;
    }

    pushLog(`🔧 切片完成：共 ${init.total} 个块`);
    setTotalBlocks(init.total);

    // GET: SSE 流式处理
    pushLog("🚀 开始流式生成...");
    const es = new EventSource("http://localhost:5000/api/qa-generate-sse");
    eventSourceRef.current = es;

    es.onmessage = (ev) => {
      if (!ev.data) return;
      const payload = JSON.parse(ev.data);

      if (payload.type === "init") {
        pushLog(`📌 开始处理，总共 ${payload.total} 个切片`);
      }

      if (payload.type === "progress") {
        setProgress(Math.round((payload.current / payload.total) * 100));
        setProcessedBlocks(payload.current);

        pushLog(`🧩 文本块 ${payload.current}/${payload.total} 完成（${payload.cost}s）`);

        setResults((prev) => [
          ...prev,
          {
            index: payload.current,
            text: payload.qa.chunk,
            qa: payload.qa,
          },
        ]);
      }

      if (payload.type === "finished") {
        pushLog(`✨ 全部完成！总耗时 ${payload.total_cost}s`);
        es.close();
        setLoading(false);
      }
    };

    es.onerror = () => {
      pushLog("❌ SSE 连接失败");
      es.close();
      setLoading(false);
    };
  };

  return (
    <div className="p-10 min-h-screen space-y-10 text-gray-200">

      {/* 标题 */}
      <h1 className="text-4xl font-bold text-gold flex items-center gap-3">
        <FileText />
        算法接口：文本 → QA 对生成
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

        {/* ============== 左侧：输入区 ============== */}
        <Card title="输入与参数配置" className="min-h-[600px]">
          <div className="space-y-6">

            {/* 上传文件 */}
            <div>
              <label className="flex items-center gap-2 text-sm text-gray-300 mb-2">
                <Upload size={18} />
                上传文本文件 (.txt)
              </label>

              <div className="border border-gold/30 bg-black/40 rounded-xl py-6 px-4 flex flex-col items-center justify-center">
                <input type="file" accept=".txt"
                  onChange={handleFileChange}
                  className="text-sm file:text-gray-300"
                />

                {file && (
                  <div className="mt-2 text-xs text-gray-400">
                    已选择：<span className="text-gold">{file.name}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 模型选择 */}
            <div className="space-y-2">
              <label className="text-sm text-gray-300">模型</label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-black/60 border border-gold/30 rounded-lg px-3 py-2 text-gray-100"
              >
                <option value="gpt-5.1">gpt-5.1</option>
                <option value="gpt-5-pro">gpt-5-pro</option>
                <option value="gpt-5-mini">gpt-5-mini</option>
                <option value="gpt-5-nano">gpt-5-nano</option>
              </select>
            </div>

            {/* API Key */}
            <div className="space-y-2">
              <label className="text-sm text-gray-300">API Key</label>
              <input
                type="password"
                className="w-full bg-black/60 border border-gold/30 rounded-lg px-3 py-2"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>

            {/* Base URL */}
            <div className="space-y-2">
              <label className="text-sm text-gray-300">Base URL</label>
              <input
                type="text"
                className="w-full bg-black/60 border border-gold/30 rounded-lg px-3 py-2"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
            </div>

            {/* Temperature */}
            <div className="space-y-2">
              <label className="text-sm text-gray-300">Temperature</label>
              <input
                type="number"
                min="0"
                max="1"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full bg-black/60 border border-gold/30 rounded-lg px-3 py-2"
              />
            </div>

            {/* 切片参数 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-gray-300">chunk_size</label>
                <input
                  type="number"
                  value={chunkSize}
                  onChange={(e) => setChunkSize(Number(e.target.value))}
                  className="w-full bg-black/60 border border-gold/30 rounded-lg px-3 py-2"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-gray-300">chunk_overlap</label>
                <input
                  type="number"
                  value={chunkOverlap}
                  onChange={(e) => setChunkOverlap(Number(e.target.value))}
                  className="w-full bg-black/60 border border-gold/30 rounded-lg px-3 py-2"
                />
              </div>

              <div className="space-y-1 col-span-2">
                <label className="text-xs text-gray-300">每块最大问题数</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={maxQuestions}
                  onChange={(e) => setMaxQuestions(Number(e.target.value))}
                  className="w-full bg-black/60 border border-gold/30 rounded-lg px-3 py-2"
                />
              </div>
            </div>

            {/* 开始按钮 */}
            <Button onClick={startGenerate} disabled={loading}
              className="flex items-center gap-2 w-fit px-6 py-3"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  正在生成...
                </>
              ) : (
                <>
                  <PlayCircle size={18} />
              {loading && (
                <div className="mb-4 text-sm text-gray-300">
                  进度：<span className="text-gold font-semibold">{progress}%</span>
                  <span className="ml-3">({processedBlocks}/{totalBlocks})</span>
                </div>
              )}
                  开始生成
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* ============== 右侧：结果区 ============== */}
        <Card title="生成结果" className="min-h-[600px]">

          {/* 进度条 */}
            {loading && (
              <div className="mb-4">
                <div className="relative w-full bg-black/40 border border-gold/30 rounded-lg overflow-hidden h-6">
                  <div
                    className="bg-gold h-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white">
                    {progress}% ({processedBlocks}/{totalBlocks})
                  </div>
                </div>
              </div>
            )}

          {/* 导出按钮 */}
          {!loading && results.length > 0 && (
            <div className="mb-4">
              <div className="flex items-center gap-3">
                <Button onClick={exportJsonl} className="flex items-center gap-2 w-fit px-4 py-2">
                  <FileDown size={18} />
                  导出原始 JSONL
                </Button>
                <Button onClick={exportAlpacaJsonl} className="flex items-center gap-2 w-fit px-4 py-2">
                  <FileDown size={18} />
                  导出 Alpaca JSONL
                </Button>
              </div>
            </div>
          )}

          {/* 结果列表 */}
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
            {results.map((blk) => (
              <div key={blk.index} className="p-4 bg-black/50 border border-gold/30 rounded-lg space-y-2">
                <div className="text-gold font-bold">文本块 {blk.index}</div>

                <div className="text-xs text-gray-400 bg-black/40 p-2 rounded max-h-24 overflow-y-auto whitespace-pre-wrap">
                  {blk.text}
                </div>

                {Object.keys(blk.qa)
                  .filter((k) => k.startsWith("问题"))
                  .map((qKey) => {
                    const idx = qKey.replace("问题", "");
                    const aKey = "答案" + idx;
                    return (
                      <div key={qKey} className="text-sm space-y-1">
                        <div className="text-gold">Q{idx}: {blk.qa[qKey]}</div>
                        <div className="text-gray-200">A{idx}: {blk.qa[aKey]}</div>
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 日志区域 */}
      <Card title="处理日志" className="min-h-[180px]">
        <div className="text-xs max-h-[150px] overflow-y-auto pr-2">
          {logs.map((line, i) => (
            <div key={i} className="text-gray-400">{line}</div>
          ))}
        </div>
      </Card>
    </div>
  );
}
