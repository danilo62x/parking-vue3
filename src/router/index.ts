import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Site público
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/public/HomeView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/unidades',
      name: 'lots',
      component: () => import('@/views/public/LotsView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/unidade/:slug',
      name: 'lot-detail',
      component: () => import('@/views/public/LotDetailView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/planos',
      name: 'plans',
      component: () => import('@/views/public/PlansView.vue'),
      meta: { layout: 'public' },
    },
    {
      path: '/contato',
      name: 'contact',
      component: () => import('@/views/public/ContactView.vue'),
      meta: { layout: 'public' },
    },

    // Autenticação (layout em branco)
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/public/LoginView.vue'),
      meta: { layout: 'blank' },
    },
    {
      path: '/registro',
      name: 'register',
      component: () => import('@/views/public/RegisterView.vue'),
      meta: { layout: 'blank' },
    },

    // Operação (guardada, layout com sidebar)
    {
      path: '/app',
      name: 'dashboard',
      component: () => import('@/views/app/DashboardView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/patio',
      name: 'yard',
      component: () => import('@/views/app/YardView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/mapa',
      name: 'map',
      component: () => import('@/views/app/MapView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/mensalistas',
      name: 'subscribers',
      component: () => import('@/views/app/SubscribersView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/tarifas',
      name: 'rates',
      component: () => import('@/views/app/RatesView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/caixa',
      name: 'cash',
      component: () => import('@/views/app/CashView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },
    {
      path: '/app/configuracoes',
      name: 'settings',
      component: () => import('@/views/app/SettingsView.vue'),
      meta: { layout: 'app', requiresAuth: true },
    },

    // 404 (layout em branco)
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/app/NotFoundView.vue'),
      meta: { layout: 'blank' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

// Equivalente ao RequireAuth do React: manda para /login?redirect=…
router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next({ name: 'login', query: { redirect: to.path } })
  } else {
    next()
  }
})

export default router
