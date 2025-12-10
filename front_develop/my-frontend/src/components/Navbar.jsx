export default function Navbar() {
  return (
    <nav
      className="
        w-full px-8 py-4
        bg-black/70 border-b border-gold/20
        backdrop-blur-lg
        flex items-center justify-between
      "
    >
      <div className="text-2xl font-bold text-gold tracking-wider animate-[goldPulse_3s_ease-in-out_infinite]">
        SHARK UI
      </div>

      <div className="flex gap-8 text-gray-300">
        <a className="hover:text-gold transition">首页</a>
        <a className="hover:text-gold transition">算法接口</a>
        <a className="hover:text-gold transition">系统设置</a>
      </div>
    </nav>
  );
}
