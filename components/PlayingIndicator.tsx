export default function PlayingIndicator() {
  return (
    <span
      className="absolute top-3 left-3 flex h-5 items-end gap-0.5"
      role="img"
      aria-label="מתנגן כעת"
      title="מתנגן כעת"
    >
      {[0, 0.2, 0.4].map((delay) => (
        <span
          key={delay}
          className="equalizer-bar block h-full w-1 rounded-full bg-emerald-500"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </span>
  );
}
