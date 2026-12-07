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
          background:
            "radial-gradient(ellipse at 18% 12%, rgba(200,164,93,0.10), transparent 28%), radial-gradient(ellipse at 82% 68%, rgba(200,164,93,0.07), transparent 30%), linear-gradient(135deg, #101013 0%, #0b0b0d 45%, #111114 100%)",
        }}
      />
      <div
        className="absolute -inset-[10%] rotate-180 opacity-40 mix-blend-screen"
        style={{
          background:
            "repeating-linear-gradient(118deg, transparent 0 78px, rgba(200,164,93,0.035) 79px 80px, transparent 81px 160px)",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(11,11,13,0.35),rgba(11,11,13,0.82)_55%,rgba(11,11,13,0.94)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,11,13,0.55),rgba(11,11,13,0.15)_30%,rgba(11,11,13,0.75)_100%)]" />
      <div className="absolute inset-x-0 top-0 h-[38vh] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(200,164,93,0.07),transparent_70%)]" />
    </div>
  );
}
