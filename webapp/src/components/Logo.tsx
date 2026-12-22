/*
 * The BoardPrep logo: the owl, and it moves (a transparent animated image cut from the owl clip). On wide screens the top bar
 * also shows the name under it, in a light-page and a dark-page version chosen by the theme in CSS.
 * People who ask for less motion, and lite mode, get a still picture of the owl instead (also chosen in CSS).
 * "onColor" is for the orange sign-in header.
 */
export default function Logo({ size = "nav", onColor = false, words = true }: { size?: "nav" | "splash"; onColor?: boolean; words?: boolean }) {
  return (
    <span className={`logo-lockup size-${size}${onColor ? " on-color" : ""}`}>
      {/* eslint-disable @next/next/no-img-element */}
      <img className="logo-mark logo-anim" src="/logo-owl-anim.webp" width={168} height={186} alt="BoardPrep" decoding="async" fetchPriority={size === "splash" ? "high" : "low"} />
      <img className="logo-mark logo-still" src="/logo-owl.webp" width={420} height={501} alt="" aria-hidden="true" decoding="async" loading="lazy" />
      {!onColor && words && (
        <>
          <img className="logo-word on-light" src="/wordmark.webp" width={546} height={121} alt="" aria-hidden="true" decoding="async" loading="lazy" />
          <img className="logo-word on-dark" src="/wordmark-dark.webp" width={546} height={121} alt="" aria-hidden="true" decoding="async" loading="lazy" />
        </>
      )}
      {/* eslint-enable @next/next/no-img-element */}
    </span>
  );
}
