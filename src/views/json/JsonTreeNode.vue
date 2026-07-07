<template>
  <!-- 容器节点（对象 / 数组） -->
  <div v-if="isContainer" class="jt-node">
    <div class="jt-line">
      <span class="jt-num">{{ line }}</span>
      <button
        v-if="!isEmpty"
        class="jt-toggle"
        :class="{ open: expanded }"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        <ChevronRight class="jt-chevron" />
      </button>
      <span v-if="keyLabel" class="tok-key">{{ keyLabel }}</span>
      <template v-if="isEmpty">
        <span>{{ brackets.open + brackets.close }}</span
        ><span v-if="comma">,</span>
      </template>
      <template v-else-if="expanded">
        <span>{{ brackets.open }}</span>
      </template>
      <template v-else>
        <button class="jt-summary" @click="expanded = true">{{ brackets.open }} … {{ brackets.close }}</button>
        <span class="jt-count">{{ countLabel }}</span
        ><span v-if="comma">,</span>
      </template>
    </div>
    <template v-if="expanded && !isEmpty">
      <div class="jt-children">
        <JsonTreeNode
          v-for="child in childEntries"
          :key="child.id"
          :value="child.value"
          :node-key="child.key"
          :depth="depth + 1"
          :line="child.line"
          :comma="child.comma"
          :fold-signal="foldSignal"
        />
      </div>
      <div class="jt-line">
        <span class="jt-num">{{ closeLine }}</span>
        <span>{{ brackets.close }}</span
        ><span v-if="comma">,</span>
      </div>
    </template>
  </div>
  <!-- 原始值节点 -->
  <div v-else class="jt-line">
    <span class="jt-num">{{ line }}</span>
    <span v-if="keyLabel" class="tok-key">{{ keyLabel }}</span>
    <span :class="primitiveClass">{{ primitiveText }}</span
    ><span v-if="comma">,</span>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronRight } from 'lucide-vue-next'
import { countFormattedLines, isPlainObject } from './json-utils'

interface FoldSignal {
  n: number
  expand: boolean
}

interface ChildEntry {
  id: string | number
  key?: string
  value: unknown
  comma: boolean
  line: number
}

const props = defineProps<{
  value: unknown
  nodeKey?: string
  depth: number
  /** 本节点首行在格式化文本中的行号 */
  line: number
  comma: boolean
  foldSignal: FoldSignal
}>()

const { t } = useI18n()

// 新挂载的节点沿用最近一次 全部展开/折叠 的状态，便于逐层浏览；根节点始终默认展开
const expanded = ref(props.foldSignal.n === 0 || props.foldSignal.expand || props.depth === 0)

watch(
  () => props.foldSignal.n,
  () => {
    expanded.value = props.foldSignal.expand || props.depth === 0
  }
)

const isContainer = computed(() => Array.isArray(props.value) || isPlainObject(props.value))

const childEntries = computed<ChildEntry[]>(() => {
  const value = props.value
  const children: ChildEntry[] = []
  // 子节点行号按各自子树占用的格式化行数累加
  let lineCursor = props.line + 1
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      children.push({ id: index, value: item, comma: index < value.length - 1, line: lineCursor })
      lineCursor += countFormattedLines(item)
    })
  } else if (isPlainObject(value)) {
    const entries = Object.entries(value)
    entries.forEach(([key, item], index) => {
      children.push({ id: key, key, value: item, comma: index < entries.length - 1, line: lineCursor })
      lineCursor += countFormattedLines(item)
    })
  }
  return children
})

// 闭合括号所在行 = 首行 + 子树总行数 - 1
const closeLine = computed(() => props.line + countFormattedLines(props.value) - 1)

const isEmpty = computed(() => childEntries.value.length === 0)

const brackets = computed(() => (Array.isArray(props.value) ? { open: '[', close: ']' } : { open: '{', close: '}' }))

const keyLabel = computed(() => (props.nodeKey !== undefined ? `${JSON.stringify(props.nodeKey)}: ` : ''))

const countLabel = computed(() =>
  Array.isArray(props.value)
    ? t('tools.json.countItems', { count: childEntries.value.length })
    : t('tools.json.countKeys', { count: childEntries.value.length })
)

const primitiveClass = computed(() => {
  switch (typeof props.value) {
    case 'string':
      return 'tok-str'
    case 'number':
      return 'tok-num'
    case 'boolean':
      return 'tok-bool'
    default:
      return 'tok-null'
  }
})

const primitiveText = computed(() => JSON.stringify(props.value))
</script>

<style scoped>
.jt-line {
  padding-left: 18px;
  border-radius: 3px;
}

.jt-line:hover {
  background: var(--color-background-mute);
}

/* 行号绝对定位到树容器（.code-output.tree）左侧预留的行号列；
   水平位置相对容器，垂直位置取其在本行中的静态位置，
   因此 .jt-line / .jt-children 等中间节点都不能设置 position */
.jt-num {
  position: absolute;
  left: 12px;
  width: var(--jt-gutter, 2ch);
  text-align: right;
  opacity: 0.4;
  user-select: none;
}

/* 折叠按钮通过负外边距悬挂在行首缩进空间内 */
.jt-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 14px;
  margin-left: -17px;
  margin-right: 1px;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  opacity: 0.45;
  cursor: pointer;
  vertical-align: -2px;
}

.jt-toggle:hover {
  opacity: 1;
}

.jt-chevron {
  width: 12px;
  height: 12px;
  transition: transform 0.15s ease;
}

.jt-toggle.open .jt-chevron {
  transform: rotate(90deg);
}

.jt-children {
  margin-left: 6px;
  padding-left: 12px;
  border-left: 1px solid var(--color-border);
}

.jt-summary {
  padding: 0 2px;
  border: none;
  border-radius: 3px;
  background: none;
  font: inherit;
  color: inherit;
  opacity: 0.75;
  cursor: pointer;
}

.jt-summary:hover {
  background: var(--color-background-mute);
  opacity: 1;
}

.jt-count {
  margin-left: 6px;
  font-size: 0.75em;
  opacity: 0.55;
  user-select: none;
}
</style>
