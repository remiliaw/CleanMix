/**
 * Deep aurora fluid backdrop built strictly with real DOM elements and multi-stop radial gradients
 * (no CSS filter: blur, no ::before/::after, no masks) so Liquid Glass WebGL2 refraction captures
 * vivid ocean-cyan and emerald light beneath every glass control.
 */
export function AuroraBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-20 overflow-hidden bg-[#030914]"
    >
      {/* Base deep ocean gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(155deg, #020612 0%, #06182c 42%, #041d29 72%, #020916 100%)',
        }}
      />

      {/* Top-left bright cyan aurora pool */}
      <div
        className="absolute -top-28 -left-24 h-[460px] w-[460px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(34, 211, 238, 0.34) 0%, rgba(14, 165, 233, 0.16) 38%, rgba(6, 182, 212, 0.04) 64%, rgba(3, 9, 20, 0) 76%)',
        }}
      />

      {/* Mid-right teal-emerald fluid wave */}
      <div
        className="absolute top-[22%] -right-28 h-[520px] w-[520px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(20, 184, 166, 0.32) 0%, rgba(16, 185, 129, 0.14) 40%, rgba(13, 148, 136, 0.03) 65%, rgba(3, 9, 20, 0) 78%)',
        }}
      />

      {/* Center sapphire refraction core */}
      <div
        className="absolute top-[46%] left-[15%] h-[420px] w-[420px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(59, 130, 246, 0.24) 0%, rgba(37, 99, 235, 0.1) 42%, rgba(3, 9, 20, 0) 74%)',
        }}
      />

      {/* Bottom dock aurora glow so floating GlassTabs bends luminous teal/cyan */}
      <div
        className="absolute -bottom-24 left-1/2 h-[380px] w-[560px] -translate-x-1/2"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(6, 182, 212, 0.36) 0%, rgba(20, 184, 166, 0.18) 42%, rgba(3, 9, 20, 0) 75%)',
        }}
      />

      {/* Subtle hairline molecular grid behind the centered phone viewport */}
      <div
        className="absolute top-0 left-1/2 h-full w-full max-w-[460px] -translate-x-1/2 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148, 163, 184, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
    </div>
  )
}
