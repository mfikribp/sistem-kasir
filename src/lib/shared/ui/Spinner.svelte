<script lang="ts">
  interface Props {
    size?: number;
    label?: string;
  }

  let { size = 20, label = 'Memuat' }: Props = $props();
</script>

<span role="status" class="inline-flex items-center">
  <svg
    class="motion-safe:animate-spin motion-reduce:animate-pulse"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
  </svg>
  <span class="sr-only">{label}</span>
</span>
