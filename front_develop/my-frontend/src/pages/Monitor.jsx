import LineChart from "../components/charts/LineChart";
import BarChart from "../components/charts/BarChart";
import GaugeChart from "../components/charts/GaugeChart";
import HeatmapChart from "../components/charts/HeatmapChart";
import NetworkGraph from "../components/charts/NetworkGraph";
import KeyUsageCard from "../components/charts/KeyUsageCard";

export default function Monitor() {
  const apiKey = localStorage.getItem("user_api_key");  // 自动读取

  return (
    <div className="px-10 py-10 min-h-screen w-full">

      {/* 主内容居中 */}
      <div className="max-w-[1500px] mx-auto space-y-20">

        <h1 className="text-5xl font-bold text-gold tracking-wide">
          系统监控中心
        </h1>

        {/* 行 1：模型图 */}
        <section>
          <h2 className="text-3xl font-bold text-gold mb-4">模型结构图</h2>
          <div className="bg-black/40 rounded-xl p-6 border border-gold/20 h-[500px]">
            <NetworkGraph />
          </div>
        </section>

        {/* 行 2：API Key 剩余额度（燃尽条） */}
        <section>
          <h2 className="text-3xl font-bold text-gold mb-4">API Key 剩余额度</h2>

          <div className="bg-black/40 rounded-xl p-6 border border-gold/20">
            <KeyUsageCard apiKey={apiKey} />
          </div>
        </section>

        {/* 行 3：趋势折线 */}
        <section>
          <h2 className="text-3xl font-bold text-gold mb-4">系统运行趋势</h2>
          <LineChart />
        </section>

        {/* 行 4：任务统计 + CPU 表盘 */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <h2 className="text-3xl font-bold text-gold mb-4">任务统计</h2>
            <BarChart />
          </div>

          <div>
            <h2 className="text-3xl font-bold text-gold mb-4">CPU 实时占用</h2>
            <div className="bg-black/40 rounded-xl p-6 border border-gold/20 h-[350px] flex items-center justify-center">
              <GaugeChart />
            </div>
          </div>
        </section>

        {/* 行 5：热力图 */}
        <section>
          <h2 className="text-3xl font-bold text-gold mb-4">频谱 / 数据 热力图</h2>
          <HeatmapChart />
        </section>


      </div>
    </div>
  );
}

