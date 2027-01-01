import { Router } from "express";
import { container } from "@/infra/container";
import { RateLimitStoreFactory } from "@/infra/http/middlewares/rate-limit-store-factory";
import { Roles } from "@/modules/identity/domain/enterprise/entities/user";
import { EnsureAuthenticated } from "@/modules/identity/infra/auth/ensure-authenticated";
import { ensureRole } from "@/modules/identity/infra/auth/ensure-role";
import { createLoginRateLimits } from "@/modules/identity/infra/http/middlewares/login-rate-limit";
import { createPasswordRecoveryRateLimits } from "@/modules/identity/infra/http/middlewares/password-recovery-rate-limit";
import { ActivateUserController } from "@/modules/identity/infra/http/controllers/activate-user.controller";
import { AuthenticateController } from "@/modules/identity/infra/http/controllers/authenticate.controller";
import { ChangeOwnPasswordController } from "@/modules/identity/infra/http/controllers/change-own-password.controller";
import { ChangeUserRoleController } from "@/modules/identity/infra/http/controllers/change-user-role.controller";
import { CreateUserController } from "@/modules/identity/infra/http/controllers/create-user.controller";
import { DeactivateUserController } from "@/modules/identity/infra/http/controllers/deactivate-user.controller";
import { DeleteOwnAccountController } from "@/modules/identity/infra/http/controllers/delete-own-account.controller";
import { DeleteUserController } from "@/modules/identity/infra/http/controllers/delete-user.controller";
import { EditMeController } from "@/modules/identity/infra/http/controllers/edit-me.controller";
import { EditUserController } from "@/modules/identity/infra/http/controllers/edit-user.controller";
import { FetchUsersController } from "@/modules/identity/infra/http/controllers/fetch-users.controller";
import { ForgotPasswordController } from "@/modules/identity/infra/http/controllers/forgot-password.controller";
import { GetMeController } from "@/modules/identity/infra/http/controllers/get-me.controller";
import { GetByIdUserController } from "@/modules/identity/infra/http/controllers/get-by-id-user.controller";
import { LogoutAllController } from "@/modules/identity/infra/http/controllers/logout-all.controller";
import { LogoutSessionController } from "@/modules/identity/infra/http/controllers/logout-session.controller";
import { RefreshSessionController } from "@/modules/identity/infra/http/controllers/refresh-session.controller";
import { ResetPasswordController } from "@/modules/identity/infra/http/controllers/reset-password.controller";

/** Middleware que exige o access token; os outros módulos o recebem pronto, sem importar de identity. */
export function createAuthMiddleware() {
  const ensureAuthenticated = container.resolve(EnsureAuthenticated);
  return ensureAuthenticated.handle.bind(ensureAuthenticated);
}

/** Login, sessões, recuperação de senha, conta do usuário logado e gerenciamento de usuários (ADMIN). */
export function createIdentityRoutes(): Router {
  const router = Router();
  const rateLimitStores = container.resolve(RateLimitStoreFactory);
  const passwordRecoveryLimits = createPasswordRecoveryRateLimits(rateLimitStores);
  const loginLimits = createLoginRateLimits(rateLimitStores);
  const auth = createAuthMiddleware();
  const admin = ensureRole(Roles.ADMIN);

  const authenticateController = container.resolve(AuthenticateController);
  const createUserController = container.resolve(CreateUserController);
  const fetchUsersController = container.resolve(FetchUsersController);
  const getByIdUserController = container.resolve(GetByIdUserController);
  const editUserController = container.resolve(EditUserController);
  const deleteUserController = container.resolve(DeleteUserController);
  const changeUserRoleController = container.resolve(ChangeUserRoleController);
  const activateUserController = container.resolve(ActivateUserController);
  const deactivateUserController = container.resolve(DeactivateUserController);
  const changeOwnPasswordController = container.resolve(ChangeOwnPasswordController);
  const getMeController = container.resolve(GetMeController);
  const editMeController = container.resolve(EditMeController);
  const deleteOwnAccountController = container.resolve(DeleteOwnAccountController);
  const logoutAllController = container.resolve(LogoutAllController);
  const refreshSessionController = container.resolve(RefreshSessionController);
  const logoutSessionController = container.resolve(LogoutSessionController);
  const forgotPasswordController = container.resolve(ForgotPasswordController);
  const resetPasswordController = container.resolve(ResetPasswordController);

  // Públicas
  router.post("/sessions", loginLimits.perIp, loginLimits.perEmail, (req, res) =>
    authenticateController.handle(req, res),
  );
  router.post("/sessions/refresh", (req, res) => refreshSessionController.handle(req, res));
  // Pública: o refresh token já identifica a sessão, e o access token pode ter vencido
  router.post("/sessions/logout", (req, res) => logoutSessionController.handle(req, res));
  router.post("/users", (req, res) => createUserController.handle(req, res));
  router.post(
    "/password/forgot",
    passwordRecoveryLimits.forgotPerIp,
    passwordRecoveryLimits.forgotPerEmail,
    (req, res) => forgotPasswordController.handle(req, res));
  router.post("/password/reset", passwordRecoveryLimits.resetPerIp, (req, res) => resetPasswordController.handle(req, res));

  // Conta do usuário logado: exige apenas o token JWT, qualquer papel
  router.get("/me", auth, (req, res) => getMeController.handle(req, res));
  router.put("/me", auth, (req, res) => editMeController.handle(req, res));
  router.delete("/me", auth, (req, res) => deleteOwnAccountController.handle(req, res));
  router.post("/me/logout-all", auth, (req, res) => logoutAllController.handle(req, res));
  router.patch("/me/password", auth, (req, res) => changeOwnPasswordController.handle(req, res));

  // Gerenciamento de usuários: exige token JWT (Authorization: Bearer <token>) de um ADMIN
  router.get("/users", auth, admin, (req, res) => fetchUsersController.handle(req, res));
  router.get("/users/:id", auth, admin, (req, res) => getByIdUserController.handle(req, res));
  router.put("/users/:id", auth, admin, (req, res) => editUserController.handle(req, res));
  router.delete("/users/:id", auth, admin, (req, res) => deleteUserController.handle(req, res));
  router.patch("/users/:id/role", auth, admin, (req, res) => changeUserRoleController.handle(req, res));
  router.patch("/users/:id/activate", auth, admin, (req, res) => activateUserController.handle(req, res));
  router.patch("/users/:id/deactivate", auth, admin, (req, res) => deactivateUserController.handle(req, res));

  return router;
}
