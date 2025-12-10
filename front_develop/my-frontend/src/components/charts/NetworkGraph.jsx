import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";

export default function NetworkGraph() {
  const chartRef = useRef(null);

  useEffect(() => {
    const chart = echarts.init(document.getElementById("networkGraph"));
    chartRef.current = chart;

    const option = {
      backgroundColor: "transparent",
      tooltip: {},
      animationDuration: 1500,
      series: [
        {
          type: "graph",
          layout: "none",     // 👈 强制固定位置，不使用 force
          roam: true,

          label: {
            show: true,
            color: "#000",
            fontWeight: "bold",
            fontSize: 18
          },

          edgeSymbol: ["circle", "arrow"],
          edgeSymbolSize: [4, 12],

          lineStyle: {
            color: "#d4af37",
            width: 2
          },
          itemStyle: {
            color: "#d4af37",
          },

          data: [
            { name: "文本输入", x: 100,  y: 300, symbolSize: 100 },
            { name: "文本切片", x: 350,  y: 300, symbolSize: 100 },
            { name: "大模型生成QA对", x: 600, y: 300, symbolSize: 175 },
            { name: "QA对自动/专家评估", x: 900, y: 300, symbolSize: 210 },
            { name: "Json文件导出", x: 1200, y: 300, symbolSize: 150 }
          ],

          links: [
            { source: "文本输入", target: "文本切片" },
            { source: "文本切片", target: "大模型生成QA对" },
            { source: "大模型生成QA对", target: "QA对自动/专家评估" },
            { source: "QA对自动/专家评估", target: "Json文件导出" }
          ]
        }
      ]
    };

    chart.setOption(option);

    // ⭐ 等 force 完成后自动放大居中
    setTimeout(() => {
      try {
        // 自动居中
        chart.dispatchAction({
          type: "graphFocus",
        });

        // 自动放大
        chart.dispatchAction({
          type: "dataZoom",
          zoom: 2.8, // 👈 初始放大倍数
        });
      } catch (e) {
        console.log("Zoom error:", e);
      }
    }, 600);

    return () => {
      chart.dispose();
    };
  }, []);

  return <div id="networkGraph" style={{ width: "100%", height: "550px" }} />;
}

