import { useState, useEffect } from 'react';

/**
 * Menampilkan angka dengan animasi count-up (easeOutCubic).
 */
export default function AnimatedNumber({ value, duration = 700, decimals = 0, suffix = '' }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let startTime = null;
    let frameId = null;
    const target = Number(value) || 0;

    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplay(target);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals).replace('.', ',')
      : Math.round(display).toLocaleString('id-ID');

  return (
    <>
      {formatted}
      {suffix}
    </>
  );
}
