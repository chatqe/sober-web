<template>
  <div class="letter-wrap" @keydown.esc="close">
    <section class="letter-stage" aria-label="给 Ming 的信" :class="{ addressed: address }">
      <div v-if="!opened" class="envelope" :key="address ? 'address' : 'seal'">
        <div v-if="address" class="address-face">
          <div class="stamp" aria-hidden="true">
            <svg viewBox="0 0 60 70" fill="none">
              <rect width="60" height="70" fill="#547879"/>
              <circle cx="42" cy="21" r="10" fill="#f4d7a2"/>
              <path d="M0 48 15 25 29 44 41 34 60 55V70H0Z" fill="#dce1ce"/>
              <path d="M0 58 18 48 36 58 48 50 60 54V70H0Z" fill="#b6c6b6"/>
              <path d="M0 62Q20 54 37 62T60 60V70H0Z" fill="#79988e"/>
            </svg>
          </div>
          <h2>To Ming</h2>
          <button id="flip2back" ref="action" type="button" class="turn" @click="show('')">翻回信封 ↺</button>
        </div>
        <div v-else class="sealed-face">
          <span class="fold" aria-hidden="true"></span>
          <button id="open" ref="action" type="button" class="open-letter" @click="show('#content')">
            <span class="seal" aria-hidden="true">
              <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6">
                <path d="M20 32C14 27 5 20 5 13S14 3 20 11C26 3 35 6 35 13S26 27 20 32Z"/>
                <path d="M9 15C11 20 15 23 19 26" stroke-linecap="round"/>
              </svg>
            </span>
            <span>拆开信封</span>
          </button>
          <button id="flip" type="button" class="turn" @click="show('#contact')">翻面 ↻</button>
        </div>
      </div>
      <article v-else id="letter" ref="paper" class="paper" tabindex="-1" aria-label="信件正文">
        <p class="recipient">Ming</p>
        <div class="letter" lang="ja">
          <p>夜にはいつも寒いよね、でも、手を繋いでいると、暖かくなるよ！</p>
          <p>どんなに寒い夜も、君と二人でいれば、ちっとも寒くない！</p>
        </div>
        <p class="signature">Hao</p>
        <button id="close" class="turn" type="button" @click="close">收起信纸</button>
      </article>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
// 兼容原信封的两个锚点。每次只渲染朝向读者的一面，隐藏面不再接受点击或焦点。
const address = computed(() => route.hash === '#contact')
const opened = computed(() => route.hash === '#content')
const paper = ref<HTMLElement>()
const action = ref<HTMLButtonElement>()

function show(hash: string) {
  void router.replace({ path: route.path, query: route.query, hash })
}

function close() {
  if (opened.value || address.value) show('')
}

watch(() => route.hash, async (hash, previous) => {
  if (previous === undefined && !hash) return
  await nextTick()
  const target = opened.value ? paper.value : action.value
  target?.focus({ preventScroll: true })
}, { immediate: true })
</script>

<style scoped>
.letter-wrap {
  display: grid;
  place-items: center;
  box-sizing: border-box;
  min-height: 78vh;
  min-height: 78svh;
  padding: clamp(92px, 15vh, 170px) 16px 50px;
  overflow-wrap: anywhere;
  font-family: Georgia, "Songti SC", "SimSun", serif;
  color: #533e33;
}
.letter-stage {
  --paper: #fff6e1;
  --ink: #7e3e37;
  width: min(100%, 600px);
  min-width: 0;
}
.envelope, .paper {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  position: relative;
  border-radius: 6px;
  border: 1px solid #d5c2a1;
  box-shadow: 0 16px 42px #261b1840, 0 3px 7px #38202433, inset 0 0 40px #a2784822;
  background: var(--paper);
}
.envelope {
  aspect-ratio: 2 / 1;
  min-height: 218px;
  animation: turn-back .42s ease-out;
}
.addressed .envelope { animation-name: turn-over; }
.sealed-face, .address-face { position: absolute; inset: 0; display: grid; place-items: center; }
.sealed-face { overflow: hidden; border-radius: inherit; background: #dcc8a7; }
.sealed-face::before, .sealed-face::after, .fold {
  position: absolute;
  inset: 0;
  content: '';
}
.sealed-face::before {
  background: linear-gradient(90deg, #fff5dd, #efdec0 50%, #fff6e1);
  clip-path: polygon(0 0, 50% 60%, 100% 0, 100% 100%, 0 100%);
}
.sealed-face::after {
  background: linear-gradient(#e2ca9e, #fff4dc 72%);
  clip-path: polygon(0 100%, 50% 38%, 100% 100%);
}
.fold {
  z-index: 1;
  background: linear-gradient(#fff8e7 16%, #f2dfb7 70%);
  clip-path: polygon(0 0, 100% 0, 50% 63%);
}
button {
  border: 0;
  cursor: pointer;
  color: var(--ink);
  font-weight: 600;
  line-height: 1.4;
  font-family: inherit;
  font-size: 15px;
  min-height: 42px;
  background: transparent;
  letter-spacing: .05em;
}
button:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; border-radius: 4px; }
button:hover { text-decoration: underline; text-underline-offset: 4px; }
.open-letter {
  z-index: 2;
  display: grid;
  justify-items: center;
  gap: 10px;
  transform: translateY(20px);
  padding: 2px 8px;
}
.seal {
  display: grid;
  place-items: center;
  width: clamp(52px, 12vw, 72px);
  aspect-ratio: 1;
  border-radius: 48% 52% 49% 51%;
  border: 3px solid #a5463d;
  background: radial-gradient(ellipse at 35% 23%, #ce6857, #94332c 70%);
  color: #ffdeba;
  box-shadow: inset 0 0 0 3px #8f3028, inset 0 0 0 4px #f8ac806e, 1px 3px 5px #60302055;
}
.seal svg { width: 52%; }
.turn { position: absolute; z-index: 3; right: 12px; bottom: 7px; padding: 4px 8px; }
.address-face h2, .recipient, .signature { color: #714835; font: italic 500 clamp(26px, 5vw, 36px)/1.4 Georgia, serif; }
.address-face h2 { padding: 0 14px 2px; border-bottom: 1px solid #c6986f; }
.stamp {
  position: absolute;
  top: 8%;
  right: 5%;
  width: clamp(36px, 10vw, 58px);
  transform: rotate(6deg);
  padding: 3px;
  outline: 2px dotted #b9a282;
}
.stamp svg { display: block; width: 100%; }
.paper {
  padding: clamp(24px, 6vw, 48px) clamp(20px, 7vw, 54px) 70px;
  animation: unfold .48s ease-out;
}
.paper:focus { outline: none; }
.paper p { margin: 0; }
.letter {
  margin: 22px 0;
  background: repeating-linear-gradient(transparent 0 calc(2em - 1px), #b588592b calc(2em - 1px) 2em);
  font-size: clamp(16px, 2.2vw, 19px);
  line-height: 2;
  line-break: strict;
}
.letter p { text-indent: 1em; }
.signature { text-align: right; }
@keyframes turn-over { from { transform: rotateY(70deg); opacity: .55; } }
@keyframes turn-back { from { transform: rotateY(-70deg); opacity: .55; } }
@keyframes unfold { from { transform: translateY(24px) rotateX(-14deg); opacity: .6; } }
@media (prefers-reduced-motion: reduce) {
  .envelope, .paper { animation: none; }
}
</style>
