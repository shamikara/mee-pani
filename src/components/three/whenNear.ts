/** Runs `start` once the element comes within `margin` of the viewport; returns a cancel function. */
export function whenNear(el: Element, start: () => void, margin = "600px") {
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      start();
    },
    { rootMargin: margin },
  );
  io.observe(el);
  return () => io.disconnect();
}
