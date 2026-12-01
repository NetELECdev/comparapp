<!--
  components/NumeroOdometro.vue
  Número que cambia como un odómetro, dígito por dígito (idea de Bruma).
  Al aparecer cuenta desde 0; cuando cambia el valor, cada dígito gira hasta el nuevo.
  Uso: <NumeroOdometro :valor="2650" signo="$" />
-->
<template>
  <span class="odometro" :aria-label="`${signo}${texto}`" role="text">
    <span v-if="signo" class="odometro-signo" aria-hidden="true">{{ signo }}</span>
    <span
      v-for="(c, i) in caracteres"
      :key="`${caracteres.length - i}`"
      class="odometro-celda"
      :class="{ 'es-sep': !c.esDigito }"
      aria-hidden="true"
    >
      <span v-if="!c.esDigito">{{ c.valor }}</span>
      <span
        v-else
        class="odometro-tira"
        :style="{ transform: `translateY(${-(mostrado ? Number(c.valor) : 0) * 10}%)`, transitionDelay: `${i * 45}ms` }"
      >
        <span v-for="d in 10" :key="d">{{ d - 1 }}</span>
      </span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

const props = withDefaults(defineProps<{
  valor: number | string | null | undefined
  signo?: string
  decimales?: number
}>(), { signo: '', decimales: 0 })

const texto = computed(() => {
  const n = Number(props.valor ?? 0)
  if (!Number.isFinite(n)) return '0'
  return n.toLocaleString('es-AR', {
    minimumFractionDigits: props.decimales,
    maximumFractionDigits: props.decimales,
  })
})

const caracteres = computed(() =>
  [...texto.value].map(ch => ({ valor: ch, esDigito: /\d/.test(ch) }))
)

// Arranca en 0 y en el siguiente cuadro gira al valor real (cuenta al entrar)
const mostrado = ref(false)
onMounted(() => {
  requestAnimationFrame(() => requestAnimationFrame(() => { mostrado.value = true }))
})
</script>

<style scoped>
.odometro {
  display: inline-flex;
  align-items: baseline;
  font-family: var(--font-precio);
  font-variant-numeric: tabular-nums;
  line-height: 1;
  white-space: nowrap;
}
.odometro-signo {
  font-size: 0.68em;
  margin-right: 0.12em;
  color: var(--text-secondary);
  font-weight: 400;
}
.odometro-celda {
  display: inline-block;
  height: 1em;
  overflow: hidden;
  position: relative;
}
.odometro-celda.es-sep { overflow: visible; }
.odometro-tira {
  display: flex;
  flex-direction: column;
  transition: transform 0.9s var(--ease-entrada, cubic-bezier(.23, 1, .32, 1));
}
.odometro-tira > span {
  height: 1em;
  line-height: 1;
}
</style>
