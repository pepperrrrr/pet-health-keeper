import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null
let tickerFn: ((time: number) => void) | null = null

/** 启动 Lenis 惯性平滑滚动,并与 ScrollTrigger 同步(lusion 式手感) */
export function startSmoothScroll(): void {
  if (lenis) return
  lenis = new Lenis({ duration: 1.15, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  tickerFn = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(tickerFn)
  gsap.ticker.lagSmoothing(0)
}

export function stopSmoothScroll(): void {
  if (!lenis) return
  if (tickerFn) gsap.ticker.remove(tickerFn)
  lenis.destroy()
  lenis = null
  tickerFn = null
}

export function scrollToTop(immediate = true): void {
  if (lenis) lenis.scrollTo(0, { immediate })
  else window.scrollTo(0, 0)
}

export const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export { gsap, ScrollTrigger }
