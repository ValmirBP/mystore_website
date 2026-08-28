'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

export type HeroSlide = { src: string; alt: string; caption: string }

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function next() {
    setIndex((current) => (current + 1) % slides.length)
  }

  function prev() {
    setIndex((current) => (current - 1 + slides.length) % slides.length)
  }

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return
    timerRef.current = setInterval(next, 4500)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [slides.length])

  function stop() {
    if (timerRef.current) clearInterval(timerRef.current)
  }

  return (
    <div
      className="relative aspect-[4/5] overflow-hidden border border-line bg-ground-raised"
      onMouseEnter={stop}
    >
      {slides.map((slide, i) => (
        <div
          key={slide.src}
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: i === index ? 1 : 0 }}
        >
          <Image src={slide.src} alt={slide.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" priority={i === 0} />
          <p className="absolute left-4 top-4 font-mono text-xs uppercase tracking-wide text-accent-ink" style={{ textShadow: '0 1px 6px rgba(0,0,0,0.5)' }}>
            {slide.caption}
          </p>
        </div>
      ))}

      <button
        type="button"
        aria-label="Previous slide"
        onClick={prev}
        className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-accent-ink"
      >
        ‹
      </button>
      <button
        type="button"
        aria-label="Next slide"
        onClick={next}
        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-accent-ink"
      >
        ›
      </button>

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
        {slides.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            aria-label={`Slide ${i + 1}`}
            onClick={() => setIndex(i)}
            className="h-2 w-2 rounded-full border border-white/85"
            style={{ background: i === index ? '#F3EFE4' : 'rgba(255,255,255,0.25)' }}
          />
        ))}
      </div>
    </div>
  )
}
