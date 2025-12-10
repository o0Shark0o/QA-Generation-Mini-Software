import { User } from "lucide-react";

export default function Topbar() {
  return (
    <header
      className="
        w-full h-16 px-8
        bg-black/50 backdrop-blur-lg
        border-b border-gold/20
        flex items-center justify-between
      "
    >
      <h1 className="text-xl font-bold text-gold tracking-wide">
        Shark's Own UI
      </h1>

      <div className="flex items-center gap-4 text-gray-300">
        <span className="hover:text-gold transition">帮助</span>
        <User className="hover:text-gold transition cursor-pointer" />
      </div>
    </header>
  );
}
