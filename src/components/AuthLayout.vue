<script setup>
const backgroundImage = '/dnsc_hallway.png'
const logoImage = '/dnsc_logo.jpg'
</script>

<template>
  <main class="auth-page">
    <div
      class="auth-background"
      :style="{ backgroundImage: `url(${backgroundImage})` }"
      aria-hidden="true"
    />
    <div class="auth-overlay" aria-hidden="true" />

    <div class="auth-content">
      <section class="auth-card">
        <div class="auth-brand">
          <img
            :src="logoImage"
            alt="Davao del Norte State College logo"
            class="auth-logo"
          />
          <p class="auth-school-name">Davao del Norte State College</p>
          <p class="auth-system-name">Class Scheduling System</p>
        </div>

        <div class="auth-panel">
          <slot />
        </div>
      </section>
      <p class="auth-footer">DNSC · Class Scheduling System · 2026</p>
    </div>
  </main>
</template>
