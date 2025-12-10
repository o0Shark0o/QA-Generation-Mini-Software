import { useEffect, useRef } from "react";
import * as echarts from "echarts";

export default function HeatmapChart() {
  const chartRef = useRef(null);

  useEffect(() => {
    const chart = echarts.init(chartRef.current);

    // 生成假数据
    const data = [];
    for (let x = 0; x < 20; x++) {
      for (let y = 0; y < 20; y++) {
        data.push([x, y, Math.random() * 100]);
      }
    }

    const option = {
      tooltip: { position: "top" },
      xAxis: {
        type: "category",
        splitArea: { show: true },
        axisLabel: { color: "#d4af37" }
      },
      yAxis: {
        type: "category",
        splitArea: { show: true },
        axisLabel: { color: "#d4af37" }
      },
      visualMap: {
        min: 0,
        max: 100,
        calculable: true,
        orient: "horizontal",
        left: "center",
        bottom: "0%", // 贴底
        inRange: {
          color: ["black", "#d4af37"]
        },
        textStyle: { color: "#d4af37" }
      },
      grid: {
        top: "5%",    // 顶部留白减少，利用上方空间
        bottom: "25%", // 底部留白，给 visualMap 腾地
        left: "10%",
        right: "10%"
      },
      series: [
        {
          type: "heatmap",
          data,
          label: { show: false },
          emphasis: { itemStyle: { shadowBlur: 10 } }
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
