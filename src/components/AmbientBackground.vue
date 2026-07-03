<template>
  <!-- 全局暖色氛围背景:奶油底 + 缓慢漂移的柔光斑,所有页面共享(纯 CSS,零开销) -->
  <div class="ambient" aria-hidden="true">
    <span class="blob b1"></span>
    <span class="blob b2"></span>
    <span class="blob b3"></span>
  </div>
</template>

<style scoped>
.ambient {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background: var(--cream);
  pointer-events: none;
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(90px);
  animation: drift 26s var(--ease-soft) infinite alternate;
}

.b1 {
  width: 52vw;
  height: 52vw;
  top: -18vw;
  right: -12vw;
  background: radial-gradient(circle, rgba(224, 167, 85, 0.16), transparent 70%);
}

.b2 {
  width: 46vw;
  height: 46vw;
  bottom: -16vw;
  left: -14vw;
  background: radial-gradient(circle, rgba(193, 121, 63, 0.12), transparent 70%);
  animation-duration: 32s;
  animation-delay: -8s;
}

.b3 {
  width: 30vw;
  height: 30vw;
  top: 32%;
  left: 8%;
  background: radial-gradient(circle, rgba(224, 167, 85, 0.08), transparent 70%);
  animation-duration: 22s;
  animation-delay: -14s;
}

@keyframes drift {
  from {
    transform: translate3d(0, 0, 0) scale(1);
  }
  to {
    transform: translate3d(4vw, -3vw, 0) scale(1.12);
  }
}
</style>
