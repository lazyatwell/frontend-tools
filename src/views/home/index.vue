<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <div class="home-page py-2">
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
      <template v-for="route in toolRoutes" :key="route.name">
        <!-- 外部链接使用 <a> 标签，在新窗口打开 -->
        <a
          v-if="route.meta?.external"
          :href="route.meta.url"
          target="_blank"
          rel="noopener noreferrer"
          class="tool-card group"
        >
          <div class="card-content">
            <div class="card-icon">
              <template v-if="route.meta?.icon">
                <component :is="route.meta.icon" class="h-10 w-10 sm:h-12 sm:w-12" />
              </template>
              <svg
                v-else
                xmlns="http://www.w3.org/2000/svg"
                class="h-10 w-10 sm:h-12 sm:w-12"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
            </div>
            <h3 class="card-title">{{ getToolName(route.name) }}</h3>
            <p class="card-description">{{ getToolDescription(route.name) }}</p>
          </div>
        </a>
        <!-- 内部路由使用 router-link -->
        <router-link v-else :to="route.path" class="tool-card group">
          <div class="card-content">
            <div class="card-icon">
              <template v-if="route.meta?.icon">
                <component :is="route.meta.icon" class="h-10 w-10 sm:h-12 sm:w-12" />
              </template>
              <svg
                v-else
                xmlns="http://www.w3.org/2000/svg"
                class="h-10 w-10 sm:h-12 sm:w-12"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
            </div>
            <h3 class="card-title">{{ getToolName(route.name) }}</h3>
            <p class="card-description">{{ getToolDescription(route.name) }}</p>
          </div>
        </router-link>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { routes } from '@/router'

const { t } = useI18n()

const whiteList = ['home', 'not-found']

const toolRoutes = computed(() => {
  return routes.filter(route => 'name' in route && 'path' in route && !whiteList.includes(route.name as string))
})

const getToolName = (name: string) => {
  return t(`tools.${name}.name`, name)
}

const getToolDescription = (name: string) => {
  return t(`tools.${name}.description`, '')
}
</script>

<style scoped>
.home-page {
  width: 100%;
}

.tool-card {
  display: block;
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 16px;
  transition: all 0.3s ease;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
}

@media (min-width: 640px) {
  .tool-card {
    padding: 24px;
  }
}

.tool-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  border-color: var(--color-border-hover);
}

/* 移动端禁用 hover 效果的 transform */
@media (hover: none) {
  .tool-card:hover {
    transform: none;
  }
}

.dark .tool-card:hover {
  box-shadow: 0 8px 24px rgba(255, 255, 255, 0.08);
}

.card-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.card-icon {
  color: var(--color-heading);
  margin-bottom: 12px;
  transition: transform 0.3s ease;
}

@media (min-width: 640px) {
  .card-icon {
    margin-bottom: 16px;
  }
}

.tool-card:hover .card-icon {
  transform: scale(1.1);
}

@media (hover: none) {
  .tool-card:hover .card-icon {
    transform: none;
  }
}

.card-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-heading);
  margin-bottom: 6px;
}

@media (min-width: 640px) {
  .card-title {
    font-size: 1.25rem;
    margin-bottom: 8px;
  }
}

.card-description {
  font-size: 0.8125rem;
  color: var(--color-text);
  opacity: 0.7;
}

@media (min-width: 640px) {
  .card-description {
    font-size: 0.875rem;
  }
}
</style>
