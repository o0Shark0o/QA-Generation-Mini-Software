import { useState } from "react";
import { Home, Cpu, Settings, Menu, Monitor } from "lucide-react";
import { Link } from "react-router-dom";

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  const menuItems = [
    { id: "home", label: "首页", icon: <Home size={20} />, path: "/" },
    { id: "algo", label: "算法接口", icon: <Cpu size={20} />, path: "/algorithm" },
    { id: "settings", label: "系统设置", icon: <Settings size={20} />, path: "/settings" },
    { id: "monitor", label: "系统监控", icon: <Monitor size={20} />, path: "/monitor" },
  ];

  return (
    <aside
      className={`
        h-screen
        bg-black/60 backdrop-blur-xl
        border-r border-gold/20
        shadow-xl shadow-black/50
        transition-all duration-300
        ${collapsed ? "w-20" : "w-64"}
        flex flex-col
      `}
    >
      {/* 顶部 LOGO + 折叠按钮 */}
      <div className="flex items-center justify-between p-4">
        {!collapsed && (
          <div className="text-2xl font-bold text-gold tracking-wider">
            Category
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-gray-300 hover:text-gold transition"
        >
          <Menu size={24} />
        </button>
      </div>

      {/* 菜单 */}
      <nav className="flex flex-col space-y-2 mt-4 px-2">
        {menuItems.map((item) => (
          <Link
            to={item.path}
            key={item.id}
            className="
              flex items-center gap-3 px-4 py-3
              rounded-lg text-left text-gray-300
              hover:bg-gold/20 hover:text-gold
              transition-all duration-300
            "
          >
            {item.icon}
            {!collapsed && <span className="font-medium">{item.label}</span>}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
