import { useEffect, useRef, useState } from "react";
import * as echarts from "echarts";

export default function GaugeChart() {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);
  const [cpu, setCpu] = useState(0);

  useEffect(() => {
    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }

    const option = {
      backgroundColor: "transparent",
      series: [
        {
          type: "gauge",
          min: 0,
          max: 100,
          progress: { show: true, width: 10, itemStyle: { color: "#d4af37" } },
          axisLine: { lineStyle: { width: 10, color: [[1, "#333"]] } },
          axisLabel: { color: "#d4af37" },
          axisTick: { show: false },
          splitLine: { color: "#666" },
          pointer: { width: 5 },
          detail: {
            fontSize: 26,
            color: "#d4af37",
            formatter: "{value}%",
          },
          data: [{ value: cpu }],
        },
      ],
    };

    chartInstance.current.setOption(option);
  }, [cpu]);

  // 🔥 每秒请求一次 CPU 实时数据
  useEffect(() => {
    const fetchCpu = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/cpu");
        const data = await res.json();
        setCpu(Math.round(data.cpu)); // 取整
      } catch (err) {
        console.error("CPU 获取失败:", err);
      }
    };

    fetchCpu();
    const timer = setInterval(fetchCpu, 1000); // 1 秒自动更新

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      ref={chartRef}
      style={{ width: "100%", height: "350px" }}
    ></div>
  );
}

