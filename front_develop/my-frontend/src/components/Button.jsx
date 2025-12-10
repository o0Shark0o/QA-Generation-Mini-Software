export default function Button({ children, onClick, type = "button", disabled = false, className = "" }) {
  const baseClass = `
    px-4 py-2 rounded-lg font-semibold
    bg-gradient-to-r from-yellow-600 to-yellow-400
    text-black
    shadow-lg
    hover:scale-105 active:scale-95
    transition-all duration-300
    animate-[goldPulse_2s_ease-in-out_infinite]
  `;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${baseClass} ${className}`}
    >
      {children}
    </button>
  );
}

