export default function Card({ title, children }) {
  return (
    <div className="
      p-6 rounded-xl
      bg-black/40 border border-gold/30
      backdrop-blur-xl
      shadow-md shadow-black/50
      hover:border-gold
      transition-all duration-300
      animate-[goldBorderFlow_3s_linear_infinite]
    ">
      <h2 className="text-xl font-bold text-gold mb-4">{title}</h2>
      <div>{children}</div>
    </div>
  );
}
