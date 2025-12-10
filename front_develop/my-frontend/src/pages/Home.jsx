import Button from "../components/Button";
import Card from "../components/Card";
import { Cpu, Monitor, ArrowRight, Settings } from "lucide-react";
import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="p-10 min-h-screen space-y-10 bg-transparent">

      {/* 页面标题 */}
      <h1 className="text-5xl font-bold text-gold drop-shadow-lg">
        欢迎来到 Shark's Own UI
      </h1>

      <p className="text-gray-300 text-lg">
        请选择你需要访问的功能模块。
      </p>

      {/* 功能入口卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

        <Link to="/monitor">
          <Card title="系统监控中心">
            <p className="text-gray-400 mb-4">查看 CPU、任务统计、热力图、模型结构图</p>
            <div className="flex items-center text-gold gap-2">
              <Monitor /> 进入监控 <ArrowRight />
            </div>
          </Card>
        </Link>

        <Link to="/algorithm">
          <Card title="算法接口调用">
            <p className="text-gray-400 mb-4">输入文本 / 上传文件，调用后端算法</p>
            <div className="flex items-center text-gold gap-2">
              <Cpu /> 进入算法接口 <ArrowRight />
            </div>
          </Card>
        </Link>

        <Link to="/settings">
          <Card title="系统设置">
            <p className="text-gray-400 mb-4">配置高级参数、服务器信息、主题风格</p>
            <div className="flex items-center text-gold gap-2">
              <Settings /> 打开设置 <ArrowRight />
            </div>
          </Card>
        </Link>

      </div>
    </div>
  );
}

