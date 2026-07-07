// @ts-expect-error vue-router is not typed
import { createRouter, createWebHistory, type RouteLocationNormalized, type NavigationGuardNext } from 'vue-router'
import HomeView from '@/views/home/index.vue'
import { ListTodo, CodeXml, Braces } from 'lucide-vue-next'

export const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: {
      title: 'MyTools',
    },
  },
  {
    path: '/text2img',
    name: 'text2img',
    component: () => import('@/views/text2img/index.vue'),
    meta: {
      title: 'MyTools-text2img',
      icon: CodeXml,
    },
  },
  {
    path: '/json',
    name: 'json',
    component: () => import('@/views/json/index.vue'),
    meta: {
      title: 'MyTools-json',
      icon: Braces,
    },
  },
  // 外部链接示例
  {
    path: '/todo',
    name: 'todo',
    meta: {
      url: 'https://todo.lazyalex.com',
      icon: ListTodo,
      external: true,
    },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to: RouteLocationNormalized, from: RouteLocationNormalized, next: NavigationGuardNext) => {
  // 路由跳转前，根据meta信息设置标题
  if (to.meta.title) {
    document.title = to.meta.title
  }
  next()
})

export default router
