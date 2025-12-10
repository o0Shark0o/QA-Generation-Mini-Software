import { useEffect, useRef, useState } from "react";
import * as echarts from "echarts";

export default function LineChart() {
  const chartRef = useRef(null);
  const chart = useRef(null);

  const [data, setData] = useState([]);
  const [labels, setLabels] = useState([]);

  useEffect(() => {
    chart.current = echarts.init(chartRef.current);

    const handleResize = () => chart.current.resize();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.current.dispose();
    };
  }, []);

  // 每秒获取内存占用
  useEffect(() => {
    const fetchMemory = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/memory");
        const json = await res.json();
        const mem = Math.round(json.memory);

        // 更新数据（最多 10 个点）
        setData((prev) => {
          const newData = [...prev, mem];
          return newData.length > 10 ? newData.slice(-10) : newData;
        });

        // 更新 X 轴标签
        setLabels((prev) => {
          // 上一个标签，如果还没有就从 0 开始
          const last = prev.length > 0 ? prev[prev.length - 1] : 0;
          const nextVal = last + 1;

          const next = [...prev, nextVal];
          return next.length > 10 ? next.slice(-10) : next;
        });
      } catch (err) {
        console.error("内存占用获取失败:", err);
      }
    };

    fetchMemory();
    const timer = setInterval(fetchMemory, 1000);
    return () => clearInterval(timer);
  }, []);

  // 数据变化时刷新图表
  useEffect(() => {
    if (!chart.current) return;

    const option = {
      backgroundColor: "rgba(0,0,0,0)",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(20,20,20,0.9)",
        borderColor: "#d4af37",
        borderWidth: 1,
        textStyle: { color: "#fff" },
      },
      xAxis: {
        type: "category",
        data: labels,
        axisLine: { lineStyle: { color: "#d4af37" } },
        axisLabel: { color: "#d4af37" },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 100,
        axisLine: { lineStyle: { color: "#d4af37" } },
        splitLine: { lineStyle: { color: "rgba(212,175,55,0.15)" } },
        axisLabel: { color: "#d4af37" },
      },
      series: [
        {
          name: "Memory %",
          type: "line",
          smooth: true,
          data: data,
          lineStyle: {
            color: "#d4af37",
            width: 3,
          },
          symbol: "circle",
          symbolSize: 10,
          itemStyle: {
            color: "#d4af37",
            shadowBlur: 12,
            shadowColor: "rgba(212,175,55,0.6)",
          },
          areaStyle: {
            color: "rgba(212,175,55,0.15)",
          },
        },
      ],
    };

    chart.current.setOption(option);
  }, [data, labels]);

  return (
    <div
      ref={chartRef}
      style={{ width: "100%", height: "400px" }}
      className="rounded-xl bg-black/40 border border-gold/20 backdrop-blur-lg p-4"
    />
  );
}
