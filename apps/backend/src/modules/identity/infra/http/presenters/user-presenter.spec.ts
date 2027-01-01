import { makeUser } from '@test/identity/factories/make-user';
import { UserPresenter } from '@/modules/identity/infra/http/presenters/user-presenter';

describe('User Presenter', () => {
  it('should expose public fields and never the password', () => {
    const user = makeUser();

    const http = UserPresenter.toHTTP(user);

    expect(http).toEqual({
      id: user.id.toString(),
      name: user.name,
      email: user.email,
      roles: user.roles,
      active: user.active,
      createdAt: user.createdAt,
    });
    expect(http).not.toHaveProperty('password');
  });
});
