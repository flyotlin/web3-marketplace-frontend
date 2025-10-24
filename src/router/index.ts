import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue')
  },
  {
    path: '/marketplace',
    name: 'Marketplace',
    component: () => import('../views/Marketplace.vue')
  },
  {
    path: '/create-listing',
    name: 'CreateListing',
    component: () => import('../views/CreateListing.vue')
  },
  {
    path: '/create',
    name: 'CreateOrder',
    component: () => import('../views/CreateOrder.vue')
  },
  {
    path: '/buyer',
    name: 'BuyerOrders',
    component: () => import('../views/BuyerOrders.vue')
  },
  {
    path: '/seller',
    name: 'SellerOrders',
    component: () => import('../views/SellerOrders.vue')
  },
  {
    path: '/order/:id',
    name: 'OrderDetail',
    component: () => import('../views/OrderDetail.vue')
  },
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('../views/Admin.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
