import { useEffect, useRef } from "react";
import * as echarts from "echarts";

export default function BarChart() {
  const chartRef = useRef(null);

  useEffect(() => {
    const chart = echarts.init(chartRef.current);

    const option = {
      backgroundColor: "rgba(0,0,0,0)",
      xAxis: {
        type: "category",
        data: ["任务A", "任务B", "任务C", "任务D"],
        axisLabel: { color: "#d4af37" },
        axisLine: { lineStyle: { color: "#d4af37" } },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#d4af37" },
        splitLine: { lineStyle: { color: "rgba(212,175,55,0.15)" } },
      },
      series: [
        {
          data: [23, 45, 12, 37],
          type: "bar",
          itemStyle: {
            color: "#d4af37",
            borderRadius: 6,
            shadowBlur: 8,
            shadowColor: "rgba(212,175,55,0.6)"
          }
        }
      ]
    };

    chart.setOption(option);
    const resize = () => chart.resize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      chart.dispose();
    };
  }, []);

  return (
    <div
      ref={chartRef}
      style={{ width: "100%", height: "350px" }}
      className="rounded-xl bg-black/40 border border-gold/20 backdrop-blur-lg p-4"
    />
  );
}
