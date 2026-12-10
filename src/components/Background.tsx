/** Фиксированный декоративный фон: чёрный камень с золотыми жилами. */
export function Background() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url('/images/black-stone-gold.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundColor: "#0b0b0d",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 18% 12%, rgba(200,164,93,0.06), transparent 30%), radial-gradient(ellipse at 82% 68%, rgba(200,164,93,0.035), transparent 32%), linear-gradient(135deg, rgba(11,11,13,0.12), rgba(11,11,13,0.34))",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(11,11,13,0.08),rgba(11,11,13,0.38)_58%,rgba(11,11,13,0.62)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,11,13,0.24),rgba(11,11,13,0.025)_32%,rgba(11,11,13,0.32)_100%)]" />
      <div className="absolute inset-x-0 top-0 h-[38vh] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(200,164,93,0.06),transparent_70%)]" />
    </div>
  );
}
