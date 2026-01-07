<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <div class="text2img-page">
    <div class="text2img-container">
      <div class="page-header">
        <h1 class="page-title">
          {{ t('tools.text2img.pageTitle') }}
        </h1>
        <p class="page-subtitle">
          {{ t('tools.text2img.pageSubtitle') }}
        </p>
      </div>

      <div class="content-grid">
        <!-- 左侧：输入区域 -->
        <div class="left-panel">
          <div class="card">
            <h3 class="card-title">
              {{ t('tools.text2img.inputLabel') }}
            </h3>
            <textarea v-model="text" :placeholder="t('tools.text2img.inputPlaceholder')" class="text-input" />
          </div>

          <div class="card style-settings-panel">
            <h3 class="card-title">
              {{ t('tools.text2img.styleSettings') }}
            </h3>
            <div class="settings-list">
              <!-- 字体大小和行高放在一行 -->
              <div class="size-row">
                <div class="size-item font-size-item">
                  <div class="setting-header">
                    <label class="setting-label">{{ t('tools.text2img.fontSize') }}</label>
                    <div class="value-input-group">
                      <input
                        type="number"
                        v-model="tempFontSize"
                        @blur="commitFontSize"
                        @keydown="e => handleKeyDown(e, commitFontSize)"
                        min="12"
                        max="120"
                        class="value-input"
                      />
                      <span class="value-unit">px</span>
                    </div>
                  </div>
                  <input v-model.number="fontSize" type="range" min="12" max="120" class="range-input" />
                </div>
                <div class="size-item">
                  <div class="setting-header">
                    <label class="setting-label">{{ t('tools.text2img.lineHeight') }}</label>
                    <div class="value-input-group">
                      <input
                        type="number"
                        v-model="tempLineHeight"
                        @blur="commitLineHeight"
                        @keydown="e => handleKeyDown(e, commitLineHeight)"
                        min="1"
                        max="2"
                        step="0.1"
                        class="value-input"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- 文字颜色 -->
              <div class="setting-item">
                <label class="setting-label">
                  {{ t('tools.text2img.textColor') }}
                </label>
                <div class="color-input-group">
                  <input v-model="textColor" type="color" class="color-picker" />
                  <input v-model="textColor" type="text" class="color-text-input" placeholder="#000000" />
                </div>
                <div class="color-presets">
                  <button
                    v-for="color in textColorPresets"
                    :key="color"
                    class="color-preset-btn"
                    :class="{ active: textColor === color }"
                    :style="{ backgroundColor: color }"
                    @click="textColor = color"
                    :title="color"
                  />
                </div>
              </div>

              <!-- 背景颜色 -->
              <div class="setting-item">
                <label class="setting-label">
                  {{ t('tools.text2img.backgroundColor') }}
                </label>
                <div class="color-input-group">
                  <input v-model="backgroundColor" type="color" class="color-picker" />
                  <input v-model="backgroundColor" type="text" class="color-text-input" placeholder="#ffffff" />
                </div>
                <div class="color-presets">
                  <button
                    v-for="color in bgColorPresets"
                    :key="color"
                    class="color-preset-btn"
                    :class="{
                      active: backgroundColor === color,
                      transparent: color === 'transparent',
                    }"
                    :style="color !== 'transparent' ? { backgroundColor: color } : {}"
                    @click="backgroundColor = color"
                    :title="color === 'transparent' ? t('tools.text2img.transparent') || '透明' : color"
                  />
                </div>
              </div>

              <!-- 内边距 -->
              <div class="setting-item">
                <div class="setting-header">
                  <label class="setting-label">{{ t('tools.text2img.padding') }}</label>
                  <div class="value-input-group">
                    <input
                      type="number"
                      v-model="tempPadding"
                      @blur="commitPadding"
                      @keydown="e => handleKeyDown(e, commitPadding)"
                      min="0"
                      :max="maxPadding"
                      class="value-input"
                    />
                    <span class="value-unit">px</span>
                  </div>
                </div>
                <input v-model.number="padding" type="range" min="0" :max="maxPadding" class="range-input" />
              </div>

              <!-- 宽度和高度放在一行 -->
              <div class="size-row">
                <div class="size-item">
                  <div class="setting-header">
                    <label class="setting-label">{{ t('tools.text2img.imageWidth') }}</label>
                    <div class="value-input-group">
                      <input
                        type="number"
                        v-model="tempCanvasWidth"
                        @blur="commitWidth"
                        @keydown="e => handleKeyDown(e, commitWidth)"
                        min="16"
                        max="1024"
                        class="value-input"
                        :disabled="autoWidth"
                      />
                      <span class="value-unit">px</span>
                    </div>
                  </div>
                  <input
                    v-model.number="canvasWidth"
                    type="range"
                    min="16"
                    max="1024"
                    step="1"
                    class="range-input"
                    :disabled="autoWidth"
                  />
                  <label class="checkbox-label">
                    <input type="checkbox" v-model="autoWidth" class="checkbox-input" />
                    <span class="checkbox-text">{{ t('tools.text2img.autoWidth') || '自动宽度' }}</span>
                  </label>
                </div>
                <div class="size-item">
                  <div class="setting-header">
                    <label class="setting-label">{{ t('tools.text2img.imageHeight') || '图片高度' }}</label>
                    <div class="value-input-group">
                      <input
                        type="number"
                        v-model="tempCanvasHeight"
                        @blur="commitHeight"
                        @keydown="e => handleKeyDown(e, commitHeight)"
                        min="16"
                        max="1024"
                        class="value-input"
                        :disabled="autoHeight"
                      />
                      <span class="value-unit">px</span>
                    </div>
                  </div>
                  <input
                    v-model.number="canvasHeight"
                    type="range"
                    min="16"
                    max="1024"
                    step="1"
                    class="range-input"
                    :disabled="autoHeight"
                  />
                  <label class="checkbox-label">
                    <input type="checkbox" v-model="autoHeight" class="checkbox-input" />
                    <span class="checkbox-text">{{ t('tools.text2img.autoHeight') || '自动高度' }}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：预览区域 -->
        <div class="card preview-card">
          <div class="preview-header">
            <h3 class="card-title">
              {{ t('tools.text2img.preview') }}
            </h3>
            <!-- 下载按钮 -->
            <button
              v-if="imageDataUrl"
              @click="downloadImage"
              class="download-btn"
              :title="t('tools.text2img.download')"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="download-icon"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
            </button>
          </div>
          <div class="preview-container" ref="previewContainerRef">
            <div class="canvas-wrapper" :style="canvasWrapperStyle">
              <canvas ref="canvasRef" class="preview-canvas" :style="canvasStyle" />
            </div>

            <div v-if="!imageDataUrl" class="preview-placeholder">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="placeholder-icon"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p class="placeholder-text">
                {{ t('tools.text2img.previewPlaceholder') }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref, watch, computed, onMounted, onUnmounted, nextTick } from 'vue'

const { t } = useI18n()

const text = ref('')
const fontSize = ref(32)
const lineHeight = ref(1.0)
const textColor = ref('#000000')
const backgroundColor = ref('#ffffff')
const padding = ref(32)
const canvasWidth = ref(800)
const canvasHeight = ref(600)
const autoWidth = ref(true)
const autoHeight = ref(true)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const previewContainerRef = ref<HTMLElement | null>(null)
const imageDataUrl = ref('')
const containerSize = ref({ width: 0, height: 0 })

// 临时输入值（用于延迟更新）
const tempFontSize = ref(fontSize.value.toString())
const tempLineHeight = ref(lineHeight.value.toString())
const tempPadding = ref(padding.value.toString())
const tempCanvasWidth = ref(canvasWidth.value.toString())
const tempCanvasHeight = ref(canvasHeight.value.toString())

// 设备像素比，用于高清渲染
const dpr = window.devicePixelRatio || 1

// 颜色预设
const textColorPresets = [
  '#000000',
  '#ffffff',
  '#666666',
  '#999999',
  '#795548',
  '#e74c3c',
  '#e67e22',
  '#f1c40f',
  '#2ecc71',
  '#1abc9c',
  '#3498db',
  '#9b59b6',
  '#e91e63',
  '#00bcd4',
]

const bgColorPresets = [
  '#ffffff',
  '#000000',
  '#f5f5f5',
  '#eeeeee',
  '#e0e0e0',
  '#ffebee',
  '#fff3e0',
  '#fffde7',
  '#e8f5e9',
  '#e0f2f1',
  '#e3f2fd',
  '#f3e5f5',
  '#fce4ec',
  'transparent',
]

// 动态计算内边距最大值（宽高较小值的一半，向下取整）
const maxPadding = computed(() => {
  const minSize = Math.min(canvasWidth.value, canvasHeight.value)
  return Math.floor(minSize / 2)
})

// 标记是否正在手动输入宽高（防止在输入过程中自动调整 padding）
const isManualSizeInput = ref(false)

// 当 maxPadding 变化时，确保 padding 不超过最大值（但在手动输入宽高时不触发）
watch(maxPadding, newMax => {
  if (!isManualSizeInput.value && padding.value > newMax) {
    padding.value = newMax
    tempPadding.value = newMax.toString()
  }
})

// 计算实际行高（像素）
const actualLineHeight = computed(() => fontSize.value * lineHeight.value)

// 计算自动宽度（基于文字内容）
const calculateAutoWidth = () => {
  if (!text.value.trim() || !canvasRef.value) return 200

  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')
  if (!ctx) return 200

  ctx.font = `${fontSize.value}px sans-serif`

  // 计算最长行的宽度
  const lines = text.value.split('\n')
  let maxLineWidth = 0

  lines.forEach(line => {
    const metrics = ctx.measureText(line)
    maxLineWidth = Math.max(maxLineWidth, metrics.width)
  })

  // 宽度 = 最长行宽度 + 内边距 * 2
  const calculatedWidth = Math.ceil(maxLineWidth) + padding.value * 2
  return Math.max(16, Math.min(1024, calculatedWidth))
}

// 计算自动高度（基于文字行数）
const calculateAutoHeight = () => {
  if (!text.value.trim()) return 100

  const lines = text.value.split('\n')
  const totalHeight = lines.length * actualLineHeight.value

  // 高度 = 文字总高度 + 内边距 * 2
  const calculatedHeight = Math.ceil(totalHeight) + padding.value * 2
  return Math.max(16, Math.min(1024, calculatedHeight))
}

// 监听自动宽度/高度的依赖变化
watch(
  [autoWidth, text, fontSize, padding],
  () => {
    if (autoWidth.value) {
      canvasWidth.value = calculateAutoWidth()
    }
  },
  { immediate: true }
)

watch(
  [autoHeight, text, fontSize, padding, lineHeight],
  () => {
    if (autoHeight.value) {
      canvasHeight.value = calculateAutoHeight()
    }
  },
  { immediate: true }
)

// 同步临时值到实际值的函数（在 blur 或 enter 时调用）
const commitFontSize = () => {
  let value = parseInt(tempFontSize.value) || 12
  value = Math.max(12, Math.min(120, value))
  fontSize.value = value
  tempFontSize.value = value.toString()
}

const commitLineHeight = () => {
  let value = parseFloat(tempLineHeight.value) || 1
  // 保留一位小数
  value = Math.round(value * 10) / 10
  value = Math.max(1, Math.min(2, value))
  lineHeight.value = value
  tempLineHeight.value = value.toString()
}

const commitPadding = () => {
  let value = parseInt(tempPadding.value) || 0
  value = Math.max(0, Math.min(maxPadding.value, value))
  padding.value = value
  tempPadding.value = value.toString()
}

const commitWidth = () => {
  if (autoWidth.value) return
  isManualSizeInput.value = true
  let value = parseInt(tempCanvasWidth.value) || 16
  value = Math.max(16, Math.min(1024, value))
  canvasWidth.value = value
  tempCanvasWidth.value = value.toString()
  // 宽度更新后，检查并调整 padding
  nextTick(() => {
    if (padding.value > maxPadding.value) {
      padding.value = maxPadding.value
      tempPadding.value = maxPadding.value.toString()
    }
    isManualSizeInput.value = false
  })
}

const commitHeight = () => {
  if (autoHeight.value) return
  isManualSizeInput.value = true
  let value = parseInt(tempCanvasHeight.value) || 16
  value = Math.max(16, Math.min(1024, value))
  canvasHeight.value = value
  tempCanvasHeight.value = value.toString()
  // 高度更新后，检查并调整 padding
  nextTick(() => {
    if (padding.value > maxPadding.value) {
      padding.value = maxPadding.value
      tempPadding.value = maxPadding.value.toString()
    }
    isManualSizeInput.value = false
  })
}

// 处理 Enter 键提交
const handleKeyDown = (e: KeyboardEvent, commitFn: () => void) => {
  if (e.key === 'Enter') {
    commitFn()
    ;(e.target as HTMLInputElement).blur()
  }
}

// 同步实际值变化到临时值（用于 range slider 或其他方式修改值时）
watch(fontSize, val => {
  tempFontSize.value = val.toString()
})
watch(lineHeight, val => {
  tempLineHeight.value = val.toString()
})
watch(padding, val => {
  tempPadding.value = val.toString()
})
watch(canvasWidth, val => {
  tempCanvasWidth.value = val.toString()
})
watch(canvasHeight, val => {
  tempCanvasHeight.value = val.toString()
})

// 计算预览区域显示尺寸
const displaySize = computed(() => {
  const maxWidth = containerSize.value.width - 32
  const maxHeight = containerSize.value.height - 32

  if (maxWidth <= 0 || maxHeight <= 0) {
    return { width: canvasWidth.value, height: canvasHeight.value }
  }

  const scaleX = maxWidth / canvasWidth.value
  const scaleY = maxHeight / canvasHeight.value
  const scale = Math.min(scaleX, scaleY, 1)

  return {
    width: Math.round(canvasWidth.value * scale),
    height: Math.round(canvasHeight.value * scale),
  }
})

// canvas wrapper 样式（使用 CSS 尺寸而非 transform 缩放，避免模糊）
const canvasWrapperStyle = computed(() => {
  if (!imageDataUrl.value) return { display: 'none' }

  return {
    width: `${displaySize.value.width}px`,
    height: `${displaySize.value.height}px`,
  }
})

// canvas 样式（填满 wrapper）
const canvasStyle = computed(() => {
  return {
    width: '100%',
    height: '100%',
  }
})

// 更新容器尺寸
const updateContainerSize = () => {
  if (previewContainerRef.value) {
    containerSize.value = {
      width: previewContainerRef.value.clientWidth,
      height: previewContainerRef.value.clientHeight,
    }
  }
}

// 生成图片
const generateImage = () => {
  if (!canvasRef.value || !text.value.trim()) {
    imageDataUrl.value = ''
    return
  }

  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // 使用 devicePixelRatio 进行高清渲染
  // canvas 实际像素尺寸 = 逻辑尺寸 * dpr
  canvas.width = canvasWidth.value * dpr
  canvas.height = canvasHeight.value * dpr

  // 缩放绘图上下文以匹配 dpr
  ctx.scale(dpr, dpr)

  // 设置背景
  if (backgroundColor.value === 'transparent') {
    // 透明背景：清除 canvas
    ctx.clearRect(0, 0, canvasWidth.value, canvasHeight.value)
  } else {
    ctx.fillStyle = backgroundColor.value
    ctx.fillRect(0, 0, canvasWidth.value, canvasHeight.value)
  }

  // 设置文字样式
  ctx.fillStyle = textColor.value
  ctx.font = `${fontSize.value}px sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'

  // 计算文字换行
  const maxWidth = canvasWidth.value - padding.value * 2
  const lines: string[] = []
  const paragraphs = text.value.split('\n')

  paragraphs.forEach(paragraph => {
    if (paragraph.trim() === '') {
      lines.push('')
      return
    }

    const words = paragraph.split(/(\s+)/)
    let currentLine = ''

    words.forEach(word => {
      const testLine = currentLine + word
      const metrics = ctx.measureText(testLine)

      if (metrics.width > maxWidth && currentLine.trim()) {
        lines.push(currentLine.trimEnd())
        currentLine = word.trimStart()
      } else {
        currentLine = testLine
      }
    })
    if (currentLine) {
      lines.push(currentLine)
    }
  })

  // 绘制文字
  const lineHeightPx = actualLineHeight.value
  const totalHeight = lines.length * lineHeightPx
  const startY = Math.max(padding.value, (canvasHeight.value - totalHeight) / 2)

  lines.forEach((line, index) => {
    const x = padding.value
    const y = startY + index * lineHeightPx
    ctx.fillText(line, x, y)
  })

  // 保存为 data URL
  imageDataUrl.value = canvas.toDataURL('image/png')
}

const downloadImage = () => {
  if (!imageDataUrl.value) return

  const link = document.createElement('a')
  link.download = `text2img-${Date.now()}.png`
  link.href = imageDataUrl.value
  link.click()
}

// 防抖函数
let debounceTimer: ReturnType<typeof setTimeout> | null = null
const debouncedGenerate = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
  debounceTimer = setTimeout(() => {
    generateImage()
  }, 150)
}

// 监听所有配置变化，自动重新生成
watch(
  [text, fontSize, lineHeight, textColor, backgroundColor, padding, canvasWidth, canvasHeight],
  () => {
    debouncedGenerate()
  },
  { immediate: true }
)

// 监听容器尺寸变化
onMounted(() => {
  updateContainerSize()
  window.addEventListener('resize', updateContainerSize)

  // 使用 ResizeObserver 监听容器尺寸变化
  if (previewContainerRef.value) {
    const resizeObserver = new ResizeObserver(updateContainerSize)
    resizeObserver.observe(previewContainerRef.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', updateContainerSize)
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
})
</script>

<style scoped>
.text2img-page {
  display: flex;
  justify-content: center;
  padding: 16px;
}

@media (min-width: 640px) {
  .text2img-page {
    padding: 8px;
  }
}

.text2img-container {
  width: 100%;
  max-width: 1400px;
}

.page-header {
  margin-bottom: 4px;
}

@media (min-width: 640px) {
  .page-header {
    margin-bottom: 8px;
  }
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
    margin-bottom: 4px;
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

.content-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 1024px) {
  .content-grid {
    grid-template-columns: 320px 1fr;
    gap: 16px;
  }
}

@media (min-width: 1280px) {
  .content-grid {
    grid-template-columns: 450px 1fr;
  }
}

.left-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

@media (min-width: 640px) {
  .left-panel {
    gap: 12px;
  }
}

.card {
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 16px;
}

.style-settings-panel {
  flex: 1;
}

@media (min-width: 640px) {
  .card {
    padding: 20px;
  }
}

.card-title {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 12px;
  color: var(--color-heading);
}

@media (min-width: 640px) {
  .card-title {
    font-size: 1.125rem;
    margin-bottom: 16px;
  }
}

.input-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  margin-bottom: 8px;
  color: var(--color-heading);
}

.text-input {
  width: 100%;
  min-height: 120px;
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-background);
  color: var(--color-text);
  font-size: 0.875rem;
  resize: vertical;
}

.text-input:focus {
  outline: none;
  border-color: var(--color-border-hover);
  box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.05);
}

@media (min-width: 640px) {
  .text-input {
    height: 100px;
    padding: 16px;
    font-size: 1rem;
  }
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (min-width: 640px) {
  .settings-list {
    gap: 16px;
  }
}

.setting-item {
  display: flex;
  flex-direction: column;
}

.setting-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

@media (min-width: 640px) {
  .setting-header {
    margin-bottom: 8px;
  }
}

.setting-label {
  display: block;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--color-heading);
}

@media (min-width: 640px) {
  .setting-label {
    font-size: 0.875rem;
  }
}

/* 数值输入框组 */
.value-input-group {
  display: flex;
  align-items: center;
  gap: 2px;
}

.value-input {
  width: 50px;
  padding: 2px 4px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-background);
  color: var(--color-text);
  font-size: 0.75rem;
  text-align: right;
  font-family: monospace;
}

.value-input:focus {
  outline: none;
  border-color: var(--color-border-hover);
}

.value-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: var(--color-background-mute);
}

/* 隐藏数字输入框的箭头 */
.value-input::-webkit-outer-spin-button,
.value-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.value-input[type='number'] {
  -moz-appearance: textfield;
  appearance: textfield;
}

.value-unit {
  font-size: 0.75rem;
  color: var(--color-text);
  opacity: 0.7;
}

@media (min-width: 640px) {
  .value-input {
    width: 56px;
    padding: 3px 6px;
    font-size: 0.8125rem;
  }

  .value-unit {
    font-size: 0.8125rem;
  }
}

.range-input {
  width: 100%;
  cursor: pointer;
}

.range-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Checkbox 样式 */
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  cursor: pointer;
}

.checkbox-input {
  width: 14px;
  height: 14px;
  cursor: pointer;
  accent-color: var(--color-heading);
}

.checkbox-text {
  font-size: 0.7rem;
  color: var(--color-text);
  opacity: 0.8;
}

@media (min-width: 640px) {
  .checkbox-input {
    width: 16px;
    height: 16px;
  }

  .checkbox-text {
    font-size: 0.75rem;
  }
}

.color-input-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-picker {
  width: 48px;
  height: 28px;
  cursor: pointer;
  border: none;
  padding: 0;
  border-radius: 4px;
}

@media (min-width: 640px) {
  .color-picker {
    width: 56px;
    height: 32px;
  }
}

.color-text-input {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-background);
  color: var(--color-text);
  font-size: 0.75rem;
  font-family: monospace;
}

.color-text-input:focus {
  outline: none;
  border-color: var(--color-border-hover);
}

@media (min-width: 640px) {
  .color-text-input {
    padding: 8px 10px;
    font-size: 0.875rem;
  }
}

/* 颜色预设 */
.color-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
}

.color-preset-btn {
  width: 12px;
  height: 12px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.color-preset-btn:hover {
  transform: scale(1.15);
  border-color: var(--color-border-hover);
}

.color-preset-btn.active {
  border-color: var(--color-heading);
  box-shadow:
    0 0 0 2px var(--color-background),
    0 0 0 4px var(--color-heading);
}

/* 透明背景按钮的棋盘格样式 */
.color-preset-btn.transparent {
  background-image:
    linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%);
  background-size: 6px 6px;
  background-position:
    0 0,
    0 3px,
    3px -3px,
    -3px 0px;
  background-color: #fff;
}

@media (min-width: 640px) {
  .color-preset-btn {
    width: 24px;
    height: 24px;
  }

  .color-preset-btn.transparent {
    background-size: 8px 8px;
    background-position:
      0 0,
      0 4px,
      4px -4px,
      -4px 0px;
  }
}

/* 尺寸行布局 */
.size-row {
  display: flex;
  gap: 12px;
}

.size-item {
  flex: 1;
  min-width: 0;
}

.size-item.font-size-item {
  flex: 2;
}

/* 预览卡片 */
.preview-card {
  display: flex;
  flex-direction: column;
}

.preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.preview-header .card-title {
  margin-bottom: 0;
}

@media (min-width: 640px) {
  .preview-header {
    margin-bottom: 16px;
  }
}

.download-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  color: var(--color-text);
  transition: all 0.2s ease;
}

.download-btn:hover {
  background: var(--color-background-mute);
  border-color: var(--color-border-hover);
  transform: scale(1.05);
}

@media (min-width: 640px) {
  .download-btn {
    width: 36px;
    height: 36px;
  }
}

.download-icon {
  width: 18px;
  height: 18px;
}

@media (min-width: 640px) {
  .download-icon {
    width: 20px;
    height: 20px;
  }
}

.preview-container {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 300px;
  overflow: hidden;
}

@media (min-width: 640px) {
  .preview-container {
    min-height: 360px;
  }
}

@media (min-width: 1024px) {
  .preview-container {
    min-height: calc(100vh - 200px);
    max-height: 800px;
  }
}

.canvas-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  /* 棋盘格背景，用于显示透明效果 */
  background-image:
    linear-gradient(45deg, #e0e0e0 25%, transparent 25%), linear-gradient(-45deg, #e0e0e0 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #e0e0e0 75%), linear-gradient(-45deg, transparent 75%, #e0e0e0 75%);
  background-size: 16px 16px;
  background-position:
    0 0,
    0 8px,
    8px -8px,
    -8px 0px;
  background-color: #fff;
  border-radius: 4px;
}

.preview-canvas {
  border: 1px solid var(--color-border);
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  /* 确保 canvas 渲染清晰 */
  image-rendering: -webkit-optimize-contrast;
  image-rendering: crisp-edges;
}

.preview-placeholder {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border: 2px dashed var(--color-border);
  border-radius: 8px;
  color: var(--color-text);
}

.placeholder-icon {
  width: 48px;
  height: 48px;
  opacity: 0.3;
}

@media (min-width: 640px) {
  .placeholder-icon {
    width: 64px;
    height: 64px;
  }
}

.placeholder-text {
  margin-top: 12px;
  font-size: 0.75rem;
  color: var(--color-text);
  opacity: 0.5;
}

@media (min-width: 640px) {
  .placeholder-text {
    margin-top: 16px;
    font-size: 0.875rem;
  }
}
</style>
