import { cookies } from 'next/headers';
import { fetchCategories } from '@/lib/api/hostCategories';
import CategoriesClient from './CategoriesClient';

// Server component: no React state here (useState is not allowed in server components).
export default async function HostCategoriesPage() {
  const categoriesPerPage = 6;
  const currentPage = 1;
  const token = (await cookies()).get('token')?.value;

  const res = await fetchCategories(
    () => {}, // loading state is handled by the client component
    currentPage,
    categoriesPerPage,
    undefined,
    token,
  );

  return <CategoriesClient initialCategories={res?.categories || []} />;
}
