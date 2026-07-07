<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <div class="json-page">
    <div class="json-container">
      <div class="page-header">
        <h1 class="page-title">{{ t('tools.json.pageTitle') }}</h1>
        <p class="page-subtitle">{{ t('tools.json.pageSubtitle') }}</p>
      </div>

      <!-- 功能 Tab 切换 -->
      <div class="tab-bar" role="tablist">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          class="tab-btn"
          :class="{ active: activeTab === tab.key }"
          role="tab"
          :aria-selected="activeTab === tab.key"
          @click="activeTab = tab.key"
        >
          {{ t(tab.labelKey) }}
        </button>
      </div>

      <!-- 格式化 / 转 TypeScript（共用同一份输入） -->
      <div v-if="activeTab !== 'diff'" class="content-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">{{ t('tools.json.input') }}</h3>
            <div class="card-actions">
              <button class="action-btn" @click="loadSample">{{ t('tools.json.loadSample') }}</button>
              <button class="action-btn" @click="input = ''">{{ t('tools.json.clear') }}</button>
            </div>
          </div>
          <textarea
            v-model="input"
            class="json-input"
            :placeholder="t('tools.json.inputPlaceholder')"
            spellcheck="false"
          />
          <p v-if="inputErrorText" class="status-line error">{{ inputErrorText }}</p>
          <p v-else-if="parseResult" class="status-line valid">
            ✓ {{ t('tools.json.valid') }} · {{ formatBytes(byteSize(debouncedInput)) }}
          </p>
        </div>

        <!-- 格式化 / 压缩输出 -->
        <div v-if="activeTab === 'format'" class="card">
          <div class="card-header">
            <h3 class="card-title">{{ t('tools.json.output') }}</h3>
            <span v-if="output" class="size-hint">{{ formatBytes(byteSize(output)) }}</span>
          </div>
          <div class="toolbar">
            <div class="segmented">
              <button class="segment-btn" :class="{ active: outputMode === 'pretty' }" @click="outputMode = 'pretty'">
                {{ t('tools.json.pretty') }}
              </button>
              <button
                class="segment-btn"
                :class="{ active: outputMode === 'minified' }"
                @click="outputMode = 'minified'"
              >
                {{ t('tools.json.minified') }}
              </button>
            </div>
            <label class="toolbar-field">
              <span class="toolbar-label">{{ t('tools.json.indent') }}</span>
              <select v-model="indent" class="toolbar-select" :disabled="outputMode === 'minified'">
                <option value="2">2</option>
                <option value="4">4</option>
                <option value="tab">Tab</option>
              </select>
            </label>
            <label class="checkbox-label">
              <input v-model="sortKeysEnabled" type="checkbox" class="checkbox-input" />
              <span class="checkbox-text">{{ t('tools.json.sortKeys') }}</span>
            </label>
            <template v-if="showTree">
              <button class="action-btn" @click="expandAll">{{ t('tools.json.expandAll') }}</button>
              <button class="action-btn" @click="collapseAll">{{ t('tools.json.collapseAll') }}</button>
            </template>
            <button class="action-btn primary" :disabled="!output" @click="copyText(output)">
              {{ copied ? t('tools.json.copied') : t('tools.json.copy') }}
            </button>
          </div>
          <!-- 树形视图：对象/数组可折叠，节点过多时退回纯文本；行号对应格式化文本的真实行号 -->
          <div v-if="showTree" class="code-output tree" :style="{ '--jt-gutter': treeGutter }">
            <JsonTreeNode
              :key="treeVersion"
              :value="displayValue"
              :depth="0"
              :line="1"
              :comma="false"
              :fold-signal="foldSignal"
            />
          </div>
          <!-- 带行号的文本输出；highlightJson 已做 HTML 转义，v-html 安全 -->
          <div v-else-if="outputHtmlLines" class="code-output lined" :style="{ '--ln-width': outputGutter }">
            <div v-for="(line, index) in outputHtmlLines" :key="index" class="cl-row">
              <span class="cl-num">{{ index + 1 }}</span>
              <span class="cl-text" v-html="line"></span>
            </div>
          </div>
          <div v-else-if="outputTextLines" class="code-output lined" :style="{ '--ln-width': outputGutter }">
            <div v-for="(line, index) in outputTextLines" :key="index" class="cl-row">
              <span class="cl-num">{{ index + 1 }}</span>
              <span class="cl-text">{{ line }}</span>
            </div>
          </div>
          <!-- 行数过多时退回整块文本（无行号） -->
          <pre v-else-if="highlightedOutput" class="code-output" v-html="highlightedOutput"></pre>
          <pre v-else-if="output" class="code-output">{{ output }}</pre>
          <div v-else class="output-placeholder">{{ t('tools.json.emptyHint') }}</div>
        </div>

        <!-- TypeScript 输出 -->
        <div v-else class="card">
          <div class="card-header">
            <h3 class="card-title">{{ t('tools.json.output') }}</h3>
          </div>
          <div class="toolbar">
            <label class="toolbar-field">
              <span class="toolbar-label">{{ t('tools.json.rootName') }}</span>
              <input v-model="rootName" type="text" class="toolbar-input" spellcheck="false" />
            </label>
            <button class="action-btn primary" :disabled="!tsOutput" @click="copyText(tsOutput)">
              {{ copied ? t('tools.json.copied') : t('tools.json.copy') }}
            </button>
          </div>
          <div v-if="tsLines" class="code-output lined" :style="{ '--ln-width': tsGutter }">
            <div v-for="(line, index) in tsLines" :key="index" class="cl-row">
              <span class="cl-num">{{ index + 1 }}</span>
              <span class="cl-text">{{ line }}</span>
            </div>
          </div>
          <pre v-else-if="tsOutput" class="code-output">{{ tsOutput }}</pre>
          <div v-else class="output-placeholder">{{ t('tools.json.emptyHint') }}</div>
        </div>
      </div>

      <!-- Diff 对比 -->
      <template v-else>
        <div class="content-grid">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">{{ t('tools.json.diffLeft') }}</h3>
              <div class="card-actions">
                <button class="action-btn" @click="loadDiffSample">{{ t('tools.json.loadSample') }}</button>
                <button class="action-btn" @click="diffLeft = ''">{{ t('tools.json.clear') }}</button>
              </div>
            </div>
            <textarea
              v-model="diffLeft"
              class="json-input diff-input"
              :placeholder="t('tools.json.inputPlaceholder')"
              spellcheck="false"
            />
            <p v-if="leftErrorText" class="status-line error">{{ leftErrorText }}</p>
          </div>
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">{{ t('tools.json.diffRight') }}</h3>
              <div class="card-actions">
                <button class="action-btn" @click="diffRight = ''">{{ t('tools.json.clear') }}</button>
              </div>
            </div>
            <textarea
              v-model="diffRight"
              class="json-input diff-input"
              :placeholder="t('tools.json.inputPlaceholder')"
              spellcheck="false"
            />
            <p v-if="rightErrorText" class="status-line error">{{ rightErrorText }}</p>
          </div>
        </div>

        <div class="card diff-result-card">
          <div class="card-header">
            <h3 class="card-title">{{ t('tools.json.diffResult') }}</h3>
            <div v-if="diffEntries && diffEntries.length" class="diff-summary">
              <span class="diff-count added">+{{ diffCounts.added }}</span>
              <span class="diff-count removed">-{{ diffCounts.removed }}</span>
              <span class="diff-count changed">~{{ diffCounts.changed }}</span>
            </div>
          </div>
          <p class="diff-note">{{ t('tools.json.diffArrayNote') }}</p>
          <div v-if="diffEntries === null" class="output-placeholder">{{ t('tools.json.diffNeedBoth') }}</div>
          <p v-else-if="diffEntries.length === 0" class="status-line valid">✓ {{ t('tools.json.diffIdentical') }}</p>
          <template v-else>
            <ul class="diff-list">
              <li v-for="(entry, index) in renderedDiff" :key="index" class="diff-item" :class="entry.kind">
                <span class="diff-badge">{{ t(DIFF_LABEL_KEYS[entry.kind]) }}</span>
                <code class="diff-path">{{ entry.path }}</code>
                <span class="diff-values">
                  <code v-if="entry.left !== undefined" class="diff-old">{{ entry.left }}</code>
                  <span v-if="entry.kind === 'changed'" class="diff-arrow">→</span>
                  <code v-if="entry.right !== undefined" class="diff-new">{{ entry.right }}</code>
                </span>
              </li>
            </ul>
            <p v-if="diffEntries.length > renderedDiff.length" class="diff-note">
              {{ t('tools.json.diffTruncated', { count: renderedDiff.length, total: diffEntries.length }) }}
            </p>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { refDebounced } from '@vueuse/core'
import JsonTreeNode from './JsonTreeNode.vue'
import {
  byteSize,
  countFormattedLines,
  countJsonNodes,
  diffJson,
  formatBytes,
  highlightJson,
  jsonToTs,
  parseJson,
  sortKeysDeep,
  type DiffEntry,
  type DiffKind,
  type ParseResult,
} from './json-utils'

const { t } = useI18n()

const TABS = [
  { key: 'format', labelKey: 'tools.json.tabFormat' },
  { key: 'ts', labelKey: 'tools.json.tabTs' },
  { key: 'diff', labelKey: 'tools.json.tabDiff' },
] as const
type TabKey = (typeof TABS)[number]['key']
const activeTab = ref<TabKey>('format')

const DIFF_LABEL_KEYS: Record<DiffKind, string> = {
  added: 'tools.json.diffAdded',
  removed: 'tools.json.diffRemoved',
  changed: 'tools.json.diffChanged',
}

// 超过该长度的输出跳过语法高亮，避免大文档卡顿
const HIGHLIGHT_LIMIT = 150000
// 超过该节点数时树形视图退回纯文本，避免渲染过多组件
const TREE_NODE_LIMIT = 5000
// 超过该行数时不渲染行号（退回整块文本），避免生成过多 DOM 节点
const LINE_NUMBER_LIMIT = 10000
// 差异条目最多渲染条数
const MAX_RENDERED_DIFF = 300
const DEBOUNCE_MS = 200

// ---------- 共享输入（格式化 / 转 TS） ----------

const input = ref('')
const debouncedInput = refDebounced(input, DEBOUNCE_MS)

const parseResult = computed(() => {
  const text = debouncedInput.value.trim()
  return text ? parseJson(text) : null
})

const describeError = (result: ParseResult | null): string => {
  if (!result || result.ok) return ''
  const position =
    result.line !== undefined && result.column !== undefined
      ? ` · ${t('tools.json.errorPosition', { line: result.line, column: result.column })}`
      : ''
  return `${t('tools.json.invalid')}${position} · ${result.message}`
}

const inputErrorText = computed(() => describeError(parseResult.value))

// ---------- 格式化 / 压缩 ----------

const outputMode = ref<'pretty' | 'minified'>('pretty')
const indent = ref<'2' | '4' | 'tab'>('2')
const sortKeysEnabled = ref(false)

// 展示用的值（树形视图与文本输出共用，键排序在这里统一处理）
const displayValue = computed<unknown>(() => {
  const result = parseResult.value
  if (!result?.ok) return undefined
  return sortKeysEnabled.value ? sortKeysDeep(result.value) : result.value
})

const output = computed(() => {
  const result = parseResult.value
  if (!result?.ok) return ''
  if (outputMode.value === 'minified') return JSON.stringify(displayValue.value)
  return JSON.stringify(displayValue.value, null, indent.value === 'tab' ? '\t' : Number(indent.value))
})

const highlightedOutput = computed(() =>
  output.value && output.value.length <= HIGHLIGHT_LIMIT ? highlightJson(output.value) : ''
)

// ---------- 带行号的文本输出 ----------

// 行号列宽度（ch 单位，随总行数的位数变化）
const gutterWidth = (lineCount: number) => `${Math.max(String(lineCount).length, 2)}ch`

const outputTextLines = computed<string[] | null>(() => {
  if (!output.value) return null
  const lines = output.value.split('\n')
  return lines.length <= LINE_NUMBER_LIMIT ? lines : null
})

const outputHtmlLines = computed<string[] | null>(() =>
  outputTextLines.value && highlightedOutput.value ? highlightedOutput.value.split('\n') : null
)

const outputGutter = computed(() => gutterWidth(outputTextLines.value?.length ?? 0))

// ---------- 树形视图（可折叠） ----------

const nodeCount = computed(() => {
  const result = parseResult.value
  return result?.ok ? countJsonNodes(result.value, TREE_NODE_LIMIT) : 0
})

const showTree = computed(
  () => outputMode.value === 'pretty' && !!parseResult.value?.ok && nodeCount.value <= TREE_NODE_LIMIT
)

// 输入变化时重建树，重置各节点的折叠状态
const treeVersion = ref(0)
watch(parseResult, () => treeVersion.value++)

// 全部展开/折叠通过递增信号广播给所有节点
const foldSignal = ref({ n: 0, expand: true })
const expandAll = () => (foldSignal.value = { n: foldSignal.value.n + 1, expand: true })
const collapseAll = () => (foldSignal.value = { n: foldSignal.value.n + 1, expand: false })

// 树形视图的行号列宽度（行号对应格式化文本的真实行号，折叠时出现间隙）
const treeGutter = computed(() => (showTree.value ? gutterWidth(countFormattedLines(displayValue.value)) : '2ch'))

// ---------- JSON -> TypeScript ----------

const rootName = ref('Root')

const tsOutput = computed(() => {
  const result = parseResult.value
  if (!result?.ok) return ''
  return jsonToTs(result.value, rootName.value.trim() || 'Root')
})

const tsLines = computed<string[] | null>(() => {
  if (!tsOutput.value) return null
  const lines = tsOutput.value.replace(/\n$/, '').split('\n')
  return lines.length <= LINE_NUMBER_LIMIT ? lines : null
})

const tsGutter = computed(() => gutterWidth(tsLines.value?.length ?? 0))

// ---------- Diff 对比 ----------

const diffLeft = ref('')
const diffRight = ref('')
const debouncedLeft = refDebounced(diffLeft, DEBOUNCE_MS)
const debouncedRight = refDebounced(diffRight, DEBOUNCE_MS)

const leftResult = computed(() => (debouncedLeft.value.trim() ? parseJson(debouncedLeft.value) : null))
const rightResult = computed(() => (debouncedRight.value.trim() ? parseJson(debouncedRight.value) : null))
const leftErrorText = computed(() => describeError(leftResult.value))
const rightErrorText = computed(() => describeError(rightResult.value))

const diffEntries = computed<DiffEntry[] | null>(() => {
  if (!leftResult.value?.ok || !rightResult.value?.ok) return null
  return diffJson(leftResult.value.value, rightResult.value.value)
})

const renderedDiff = computed(() => (diffEntries.value ?? []).slice(0, MAX_RENDERED_DIFF))

const diffCounts = computed(() => {
  const counts: Record<DiffKind, number> = { added: 0, removed: 0, changed: 0 }
  for (const entry of diffEntries.value ?? []) counts[entry.kind]++
  return counts
})

// ---------- 复制 ----------

const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | null = null

const copyText = async (text: string) => {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => (copied.value = false), 1500)
  } catch {
    // 剪贴板不可用（非安全上下文等）时静默失败
  }
}

onUnmounted(() => {
  if (copiedTimer) clearTimeout(copiedTimer)
})

// ---------- 示例数据 ----------

const SAMPLE_JSON = {
  id: 1024,
  name: 'frontend-tools',
  isPublic: true,
  homepage: 'https://tools.lazyalex.com',
  tags: ['vue', 'vite', 'tools'],
  owner: { name: 'alex', email: 'alex@example.com' },
  packages: [
    { name: 'text2img', downloads: 420, deprecated: false },
    { name: 'json-toolbox', downloads: 99 },
  ],
  lastRelease: null,
}

const loadSample = () => {
  input.value = JSON.stringify(SAMPLE_JSON, null, 2)
}

const DIFF_SAMPLE_A = {
  version: '1.0.0',
  features: ['text2img', 'todo'],
  config: { theme: 'light', language: 'zh-CN' },
  deprecated: true,
}

const DIFF_SAMPLE_B = {
  version: '1.1.0',
  features: ['text2img', 'todo', 'json'],
  config: { theme: 'dark', language: 'zh-CN', autoSave: true },
}

const loadDiffSample = () => {
  diffLeft.value = JSON.stringify(DIFF_SAMPLE_A, null, 2)
  diffRight.value = JSON.stringify(DIFF_SAMPLE_B, null, 2)
}
</script>

<style scoped>
.json-page {
  display: flex;
  justify-content: center;
  padding: 16px;
}

@media (min-width: 640px) {
  .json-page {
    padding: 8px;
  }
}

.json-container {
  width: 100%;
  max-width: 1400px;
}

.page-header {
  margin-bottom: 8px;
}

.page-title {
  font-size: 1.25rem;
  font-weight: 700;
  margin-bottom: 4px;
  color: var(--color-heading);
}

@media (min-width: 640px) {
  .page-title {
    font-size: 1.5rem;
  }
}

.page-subtitle {
  font-size: 0.875rem;
  color: var(--color-text);
  opacity: 0.8;
}

@media (min-width: 640px) {
  .page-subtitle {
    font-size: 1rem;
  }
}

/* Tab 栏 */
.tab-bar {
  display: flex;
  gap: 8px;
  margin: 12px 0 16px;
  flex-wrap: wrap;
}

.tab-btn {
  padding: 6px 14px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-background-soft);
  color: var(--color-text);
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tab-btn:hover {
  background: var(--color-background-mute);
  border-color: var(--color-border-hover);
}

.tab-btn.active {
  color: var(--color-heading);
  border-color: var(--color-heading);
  background: var(--color-background-mute);
  font-weight: 600;
}

/* 布局 */
.content-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 1024px) {
  .content-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.content-grid > .card {
  min-width: 0;
}

.card {
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 16px;
}

@media (min-width: 640px) {
  .card {
    padding: 20px;
  }
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.card-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--color-heading);
}

@media (min-width: 640px) {
  .card-title {
    font-size: 1.125rem;
  }
}

.card-actions {
  display: flex;
  gap: 6px;
}

/* 按钮 */
.action-btn {
  padding: 4px 10px;
  font-size: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-background);
  color: var(--color-text);
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.action-btn:hover:not(:disabled) {
  background: var(--color-background-mute);
  border-color: var(--color-border-hover);
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn.primary {
  color: var(--color-heading);
  border-color: var(--color-heading);
  font-weight: 500;
}

/* 输入区 */
.json-input {
  width: 100%;
  min-height: 220px;
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-background);
  color: var(--color-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  line-height: 1.6;
  resize: vertical;
  tab-size: 2;
}

@media (min-width: 640px) {
  .json-input {
    min-height: 320px;
  }
}

.json-input:focus {
  outline: none;
  border-color: var(--color-border-hover);
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.05);
}

.diff-input {
  min-height: 200px;
}

@media (min-width: 640px) {
  .diff-input {
    min-height: 260px;
  }
}

/* 状态提示 */
.status-line {
  margin-top: 8px;
  font-size: 0.75rem;
  word-break: break-word;
}

.status-line.error {
  color: #e5484d;
}

.status-line.valid {
  color: #30a46c;
}

.size-hint {
  font-size: 0.75rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: var(--color-text);
  opacity: 0.7;
}

/* 工具条 */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.segmented {
  display: inline-flex;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  overflow: hidden;
}

.segment-btn {
  padding: 4px 10px;
  font-size: 0.75rem;
  border: none;
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
  transition: all 0.2s ease;
}

.segment-btn + .segment-btn {
  border-left: 1px solid var(--color-border);
}

.segment-btn.active {
  background: var(--color-background-mute);
  color: var(--color-heading);
  font-weight: 600;
}

.toolbar-field {
  display: flex;
  align-items: center;
  gap: 6px;
}

.toolbar-label {
  font-size: 0.75rem;
  color: var(--color-text);
  opacity: 0.8;
  white-space: nowrap;
}

.toolbar-select,
.toolbar-input {
  padding: 3px 6px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-background);
  color: var(--color-text);
  font-size: 0.75rem;
}

.toolbar-select:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.toolbar-input {
  width: 130px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.toolbar-select:focus,
.toolbar-input:focus {
  outline: none;
  border-color: var(--color-border-hover);
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.checkbox-input {
  width: 14px;
  height: 14px;
  cursor: pointer;
  accent-color: var(--color-heading);
}

.checkbox-text {
  font-size: 0.75rem;
  color: var(--color-text);
  opacity: 0.8;
  white-space: nowrap;
}

/* 输出区 */
.code-output {
  min-height: 220px;
  max-height: 70vh;
  overflow: auto;
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-background);
  color: var(--color-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.8125rem;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  tab-size: 2;
}

@media (min-width: 640px) {
  .code-output {
    min-height: 320px;
  }
}

/* 树形视图容器：行内布局由 JsonTreeNode 控制，不需要 pre 的空白语义；
   左侧多留出行号列宽度（JsonTreeNode 的 .jt-num 绝对定位到这一列） */
.code-output.tree {
  position: relative;
  white-space: normal;
  padding-left: calc(12px + var(--jt-gutter, 2ch) + 10px);
}

/* 带行号的文本输出 */
.code-output.lined {
  white-space: normal;
}

.cl-row {
  display: flex;
  align-items: flex-start;
  border-radius: 3px;
}

.cl-row:hover {
  background: var(--color-background-mute);
}

.cl-num {
  flex-shrink: 0;
  width: var(--ln-width, 2ch);
  margin-right: 12px;
  text-align: right;
  opacity: 0.4;
  user-select: none;
}

.cl-text {
  flex: 1;
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.output-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 220px;
  border: 2px dashed var(--color-border);
  border-radius: 8px;
  color: var(--color-text);
  opacity: 0.5;
  font-size: 0.875rem;
  text-align: center;
  padding: 16px;
}

@media (min-width: 640px) {
  .output-placeholder {
    min-height: 320px;
  }
}

/* JSON 语法高亮（v-html 注入的 span 需要 :deep） */
.code-output :deep(.tok-key) {
  color: #0550ae;
}

.code-output :deep(.tok-str) {
  color: #1a7f37;
}

.code-output :deep(.tok-num) {
  color: #b35900;
}

.code-output :deep(.tok-bool) {
  color: #8250df;
}

.code-output :deep(.tok-null) {
  color: #cf222e;
}

.dark .code-output :deep(.tok-key) {
  color: #79c0ff;
}

.dark .code-output :deep(.tok-str) {
  color: #7ee787;
}

.dark .code-output :deep(.tok-num) {
  color: #ffa657;
}

.dark .code-output :deep(.tok-bool) {
  color: #d2a8ff;
}

.dark .code-output :deep(.tok-null) {
  color: #ff7b72;
}

/* Diff 结果 */
.diff-result-card {
  margin-top: 16px;
}

.diff-summary {
  display: flex;
  gap: 6px;
  font-size: 0.75rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.diff-count {
  padding: 2px 8px;
  border-radius: 999px;
}

.diff-count.added {
  color: #30a46c;
  background: rgba(48, 164, 108, 0.12);
}

.diff-count.removed {
  color: #e5484d;
  background: rgba(229, 72, 77, 0.12);
}

.diff-count.changed {
  color: #e8912d;
  background: rgba(232, 145, 45, 0.12);
}

.diff-note {
  font-size: 0.75rem;
  color: var(--color-text);
  opacity: 0.6;
  margin-bottom: 8px;
}

.diff-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 60vh;
  overflow: auto;
}

.diff-item {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  padding: 6px 8px;
  border-bottom: 1px solid var(--color-border);
  font-size: 0.8125rem;
}

.diff-item:last-child {
  border-bottom: none;
}

.diff-badge {
  font-size: 0.6875rem;
  padding: 1px 8px;
  border-radius: 999px;
  flex-shrink: 0;
  white-space: nowrap;
}

.diff-item.added .diff-badge {
  color: #30a46c;
  background: rgba(48, 164, 108, 0.12);
}

.diff-item.removed .diff-badge {
  color: #e5484d;
  background: rgba(229, 72, 77, 0.12);
}

.diff-item.changed .diff-badge {
  color: #e8912d;
  background: rgba(232, 145, 45, 0.12);
}

.diff-path {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: var(--color-heading);
  word-break: break-all;
}

.diff-values {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.diff-old {
  color: #e5484d;
  background: rgba(229, 72, 77, 0.1);
  padding: 0 4px;
  border-radius: 4px;
  word-break: break-all;
}

.diff-new {
  color: #30a46c;
  background: rgba(48, 164, 108, 0.1);
  padding: 0 4px;
  border-radius: 4px;
  word-break: break-all;
}

.diff-arrow {
  opacity: 0.6;
}
</style>
