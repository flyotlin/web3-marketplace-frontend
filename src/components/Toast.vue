<template>
  <div class="fixed top-4 right-4 z-50 space-y-2">
    <transition-group name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        :class="[
          'toast',
          `toast-${toast.type}`
        ]"
      >
        <div class="flex items-center space-x-2">
          <span class="toast-icon">{{ getIcon(toast.type) }}</span>
          <span>{{ toast.message }}</span>
        </div>
        <button @click="removeToast(toast.id)" class="toast-close">×</button>
      </div>
    </transition-group>
  </div>
</template>

<script setup lang="ts">
import { useToast } from '@/composables/useToast'
import type { ToastMessage } from '@/types'

const { toasts, removeToast } = useToast()

const getIcon = (type: ToastMessage['type']) => {
  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  }
  return icons[type]
}
</script>

<style scoped>
.toast {
  @apply flex items-center justify-between bg-white border rounded-lg shadow-lg p-4 min-w-[300px] max-w-md;
}

.toast-success {
  @apply border-success text-success;
}

.toast-error {
  @apply border-error text-error;
}

.toast-warning {
  @apply border-warning text-warning;
}

.toast-info {
  @apply border-primary text-primary;
}

.toast-icon {
  @apply text-xl font-bold;
}

.toast-close {
  @apply text-2xl font-bold opacity-50 hover:opacity-100 transition-opacity;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from {
  transform: translateX(100%);
  opacity: 0;
}

.toast-leave-to {
  transform: translateX(100%);
  opacity: 0;
}
</style>
