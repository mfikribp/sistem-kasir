<script lang="ts">
  /**
   * Logo sementara (dummy).
   * Saat logo asli sudah ada: taruh file di folder static/ lalu ganti isi elemen
   * <span> di bawah dengan <img src="/logo.svg" alt="" class="h-full w-full object-contain" />.
   */
  interface Props {
    size?: 'sm' | 'md' | 'lg';
    class?: string;
  }

  let { size = 'sm', class: className = '' }: Props = $props();

  const box: Record<NonNullable<Props['size']>, string> = {
    sm: 'size-8 rounded-xl',
    md: 'size-10 rounded-xl',
    lg: 'size-12 rounded-2xl'
  };
  const icon: Record<NonNullable<Props['size']>, string> = {
    sm: 'size-4.5',
    md: 'size-5.5',
    lg: 'size-6'
  };
</script>

<span
  class="bg-brand flex shrink-0 items-center justify-center text-white shadow-xs {box[
    size
  ]} {className}"
  aria-hidden="true"
>
  <svg
    class={icon[size]}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.1"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M4 9l1.5-5h13L20 9" />
    <path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" />
    <path d="M9 14h6" />
  </svg>
</span>
