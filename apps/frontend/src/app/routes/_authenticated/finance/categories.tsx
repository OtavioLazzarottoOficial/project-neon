import { createFileRoute } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getCategories } from '@/features/finance/api/get-categories'
import { CategoriesPage } from '@/features/finance/components/categories-page'

export const Route = createFileRoute('/_authenticated/finance/categories')({
  loader: () => getCategories(),
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: CategoriesRoute,
})

function CategoriesRoute() {
  return <CategoriesPage categories={Route.useLoaderData()} />
}
