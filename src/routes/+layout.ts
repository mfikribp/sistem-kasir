import { auth, isLoginPath, requireLogin } from '$shared/auth';
import { redirect } from '@sveltejs/kit';
import type { LayoutLoad } from './$types';

export const ssr = false;
export const prerender = false;

export const load: LayoutLoad = async ({ url }) => {
  await requireLogin(url.pathname);

  if (auth.isLoggedIn && isLoginPath(url.pathname)) {
    redirect(307, '/kasir');
  }
};
