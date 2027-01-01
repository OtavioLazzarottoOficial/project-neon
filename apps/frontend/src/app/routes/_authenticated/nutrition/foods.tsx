import { createFileRoute, useRouter } from '@tanstack/react-router'
import { PageError, PageLoading } from '@/components/page-status'
import { getFoods } from '@/features/nutrition/api/get-foods'
import { FoodsPage } from '@/features/nutrition/components/foods-page'

export const Route = createFileRoute('/_authenticated/nutrition/foods')({
  loader: async () => ({ foods: await getFoods() }),
  pendingComponent: PageLoading,
  errorComponent: PageError,
  component: FoodsRoute,
})

function FoodsRoute() {
  const { foods } = Route.useLoaderData()
  const router = useRouter()

  return <FoodsPage foods={foods} onChanged={() => router.invalidate()} />
}
