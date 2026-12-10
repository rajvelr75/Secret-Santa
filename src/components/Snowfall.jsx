const SNOWFLAKES = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${((i * 37) % 100)}%`,
  duration: `${5 + (i % 4)}s`,
  delay: `${(i * 0.7) % 5}s`,
  opacity: 0.3 + ((i * 13) % 50) / 100,
}));

export default function Snowfall() {
  return (
    <div className="snow-container">
      {SNOWFLAKES.map((flake) => (
        <div
          key={flake.id}
          className="snowflake"
          style={{
            left: flake.left,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            opacity: flake.opacity,
          }}
        >
          ❄
        </div>
      ))}
    </div>
  );
}
