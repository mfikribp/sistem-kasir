import { initAuth } from '$shared/auth';

// Pastikan sesi tersimpan sudah terbaca sebelum halaman tampil.
export const load = async () => {
  await initAuth();
};
