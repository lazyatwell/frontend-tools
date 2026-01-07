<template>
  <div class="min-h-screen bg-[var(--color-background)] text-[var(--color-text)] transition-colors duration-300">
    <header
      class="sticky top-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-background-soft)]/95 backdrop-blur-sm flex justify-center"
    >
      <div class="container mx-auto px-3 sm:px-4 py-3 sm:py-4 flex items-center justify-between gap-2">
        <router-link
          to="/"
          class="flex items-center gap-1.5 sm:gap-2 text-base sm:text-xl font-bold text-[var(--color-heading)] hover:opacity-80 transition-opacity"
        >
          <img src="@/assets/hammer.png" alt="Logo" class="h-6 w-6 sm:h-8 sm:w-8" />
          <span class="truncate">{{ t('nav.siteName') }}</span>
        </router-link>
        <div class="flex items-center gap-1 sm:gap-2">
          <!-- 语言切换 -->
          <div class="relative">
            <button
              @click="showLangMenu = !showLangMenu"
              class="flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg hover:bg-[var(--color-background-mute)] transition-colors text-sm"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4 sm:h-5 sm:w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
                />
              </svg>
              <span class="hidden sm:inline">{{ currentLocaleLabel }}</span>
            </button>
            <div
              v-if="showLangMenu"
              class="absolute right-0 top-full mt-1 py-1 bg-[var(--color-background-soft)] border border-[var(--color-border)] rounded-lg shadow-lg min-w-[100px] z-50"
            >
              <button
                v-for="lang in SUPPORTED_LOCALES"
                :key="lang.value"
                @click="changeLocale(lang.value)"
                class="w-full px-4 py-2 text-left text-sm hover:bg-[var(--color-background-mute)] transition-colors"
                :class="{ 'font-semibold': locale === lang.value }"
              >
                {{ lang.label }}
              </button>
            </div>
          </div>
          <!-- 主题切换 -->
          <button
            @click="() => toggleDark()"
            class="p-1.5 sm:p-2 rounded-lg hover:bg-[var(--color-background-mute)] transition-colors"
            :aria-label="isDark ? t('common.lightMode') : t('common.darkMode')"
          >
            <svg
              v-if="isDark"
              xmlns="http://www.w3.org/2000/svg"
              class="h-4 w-4 sm:h-5 sm:w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
            <svg
              v-else
              xmlns="http://www.w3.org/2000/svg"
              class="h-4 w-4 sm:h-5 sm:w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
              />
            </svg>
          </button>
        </div>
      </div>
    </header>
    <main class="w-full mx-auto px-2 py-1 sm:px-4">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useDark, useToggle } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LOCALES, type Locale } from './i18n'

const { t, locale } = useI18n()

const isDark = useDark({
  storageKey: 'theme',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: 'light',
})
const toggleDark = useToggle(isDark)

// 语言切换
const showLangMenu = ref(false)

const currentLocaleLabel = computed(() => {
  return SUPPORTED_LOCALES.find(l => l.value === locale.value)?.label || 'English'
})

const changeLocale = (newLocale: Locale) => {
  locale.value = newLocale
  localStorage.setItem('locale', newLocale)
  showLangMenu.value = false
}

// 点击外部关闭菜单
const handleClickOutside = (e: MouseEvent) => {
  const target = e.target as HTMLElement
  if (!target.closest('.relative')) {
    showLangMenu.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>
