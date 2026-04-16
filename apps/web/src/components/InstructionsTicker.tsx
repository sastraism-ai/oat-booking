const messages = [
  "Keep your Name, Registration Number, Branch, Department, and Year ready",
  "You will be auto-redirected when it is your turn",
  "You will get only 50 seconds to complete booking",
  "Once time ends, you will be logged out automatically",
  "Do not refresh unnecessarily",
  "Only registration-session users can proceed",
  "Re-entry requires registration access and queue join again"
];

export const InstructionsTicker = () => {
  const items = [...messages, ...messages];
  return (
    <div className="w-full overflow-hidden border-y border-white/10 bg-oat-black/80">
      <div className="flex whitespace-nowrap gap-12 py-2 px-4 animate-ticker">
        {items.map((message, idx) => (
          <span
            key={`${message}-${idx}`}
            className="text-xs uppercase tracking-[0.35em] text-zinc-300"
          >
            {message}
          </span>
        ))}
      </div>
    </div>
  );
};
