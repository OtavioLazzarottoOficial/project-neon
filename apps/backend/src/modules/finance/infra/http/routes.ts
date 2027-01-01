import { type RequestHandler, Router } from "express";
import { container } from "@/infra/container";
import { CreateCategoryController } from "@/modules/finance/infra/http/controllers/create-category.controller";
import { CreateTransactionController } from "@/modules/finance/infra/http/controllers/create-transaction.controller";
import { DeleteCategoryController } from "@/modules/finance/infra/http/controllers/delete-category.controller";
import { DeleteTransactionController } from "@/modules/finance/infra/http/controllers/delete-transaction.controller";
import { EditCategoryController } from "@/modules/finance/infra/http/controllers/edit-category.controller";
import { EditTransactionController } from "@/modules/finance/infra/http/controllers/edit-transaction.controller";
import { FetchCategoriesController } from "@/modules/finance/infra/http/controllers/fetch-categories.controller";
import { FetchTransactionsController } from "@/modules/finance/infra/http/controllers/fetch-transactions.controller";
import { GetDashboardController } from "@/modules/finance/infra/http/controllers/get-dashboard.controller";
import { CreateRecurrenceController } from "@/modules/finance/infra/http/controllers/create-recurrence.controller";
import { DeleteRecurrenceController } from "@/modules/finance/infra/http/controllers/delete-recurrence.controller";
import { EditRecurrenceController } from "@/modules/finance/infra/http/controllers/edit-recurrence.controller";
import { FetchRecurrencesController } from "@/modules/finance/infra/http/controllers/fetch-recurrences.controller";
import { SetSpendingLimitController } from "@/modules/finance/infra/http/controllers/set-spending-limit.controller";
import { FetchAccountsController } from "@/modules/finance/infra/http/controllers/fetch-accounts.controller";
import { CreateAccountController } from "@/modules/finance/infra/http/controllers/create-account.controller";
import { EditAccountController } from "@/modules/finance/infra/http/controllers/edit-account.controller";
import { DeleteAccountController } from "@/modules/finance/infra/http/controllers/delete-account.controller";
import { FetchTransfersController } from "@/modules/finance/infra/http/controllers/fetch-transfers.controller";
import { CreateTransferController } from "@/modules/finance/infra/http/controllers/create-transfer.controller";
import { DeleteTransferController } from "@/modules/finance/infra/http/controllers/delete-transfer.controller";

interface FinanceRoutesDeps {
  /** Middleware que exige o access token (vem do módulo identity, montado em infra/http/routes). */
  auth: RequestHandler;
}

/** Finanças: qualquer usuário logado, sempre com os próprios dados (o dono vem do token). */
export function createFinanceRoutes({ auth }: FinanceRoutesDeps): Router {
  const router = Router();

  const createCategoryController = container.resolve(CreateCategoryController);
  const createTransactionController = container.resolve(CreateTransactionController);
  const deleteCategoryController = container.resolve(DeleteCategoryController);
  const deleteTransactionController = container.resolve(DeleteTransactionController);
  const editCategoryController = container.resolve(EditCategoryController);
  const editTransactionController = container.resolve(EditTransactionController);
  const fetchCategoriesController = container.resolve(FetchCategoriesController);
  const fetchTransactionsController = container.resolve(FetchTransactionsController);
  const getDashboardController = container.resolve(GetDashboardController);
  const fetchRecurrencesController = container.resolve(FetchRecurrencesController);
  const setSpendingLimitController = container.resolve(SetSpendingLimitController);
  const fetchAccountsController = container.resolve(FetchAccountsController);
  const createAccountController = container.resolve(CreateAccountController);
  const editAccountController = container.resolve(EditAccountController);
  const deleteAccountController = container.resolve(DeleteAccountController);
  const fetchTransfersController = container.resolve(FetchTransfersController);
  const createTransferController = container.resolve(CreateTransferController);
  const deleteTransferController = container.resolve(DeleteTransferController);
  const createRecurrenceController = container.resolve(CreateRecurrenceController);
  const editRecurrenceController = container.resolve(EditRecurrenceController);
  const deleteRecurrenceController = container.resolve(DeleteRecurrenceController);

  // Categorias
  router.get("/categories", auth, (req, res) => fetchCategoriesController.handle(req, res));
  router.post("/categories", auth, (req, res) => createCategoryController.handle(req, res));
  router.put("/categories/:id", auth, (req, res) => editCategoryController.handle(req, res));
  router.delete("/categories/:id", auth, (req, res) => deleteCategoryController.handle(req, res));

  // Lançamentos
  router.get("/transactions", auth, (req, res) => fetchTransactionsController.handle(req, res));
  router.post("/transactions", auth, (req, res) => createTransactionController.handle(req, res));
  router.put("/transactions/:id", auth, (req, res) => editTransactionController.handle(req, res));
  router.delete("/transactions/:id", auth, (req, res) => deleteTransactionController.handle(req, res));

  // Recorrências
  router.get("/recurrences", auth, (req, res) => fetchRecurrencesController.handle(req, res));
  router.post("/recurrences", auth, (req, res) => createRecurrenceController.handle(req, res));
  router.put("/recurrences/:id", auth, (req, res) => editRecurrenceController.handle(req, res));
  router.delete("/recurrences/:id", auth, (req, res) => deleteRecurrenceController.handle(req, res));

  // Contas e transferências
  router.get("/accounts", auth, (req, res) => fetchAccountsController.handle(req, res));
  router.post("/accounts", auth, (req, res) => createAccountController.handle(req, res));
  router.put("/accounts/:id", auth, (req, res) => editAccountController.handle(req, res));
  router.delete("/accounts/:id", auth, (req, res) => deleteAccountController.handle(req, res));
  router.get("/transfers", auth, (req, res) => fetchTransfersController.handle(req, res));
  router.post("/transfers", auth, (req, res) => createTransferController.handle(req, res));
  router.delete("/transfers/:id", auth, (req, res) => deleteTransferController.handle(req, res));

  // Painel e limite de gastos do mês
  router.get("/dashboard", auth, (req, res) => getDashboardController.handle(req, res));
  router.put("/spending-limit", auth, (req, res) => setSpendingLimitController.handle(req, res));

  return router;
}
