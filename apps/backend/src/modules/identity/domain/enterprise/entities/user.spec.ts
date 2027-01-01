import { makeUser } from '@test/identity/factories/make-user';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

describe('User entity', () => {
  it('sets createdAt and leaves updatedAt null on creation', () => {
    const user = makeUser();

    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.updatedAt).toBeNull();
  });

  it('disables, activates and changes role, touching updatedAt', () => {
    const user = makeUser();

    user.disable();
    expect(user.active).toBe(false);
    expect(user.updatedAt).toBeInstanceOf(Date);

    user.activate();
    expect(user.active).toBe(true);

    user.changeRole(Roles.ADMIN);
    expect(user.roles).toBe(Roles.ADMIN);
  });

  it('changes name and email, touching updatedAt', () => {
    const user = makeUser();

    user.name = 'Jane Doe';
    user.email = 'jane@doe.com';

    expect(user.name).toBe('Jane Doe');
    expect(user.email).toBe('jane@doe.com');
    expect(user.updatedAt).toBeInstanceOf(Date);
  });

  it('changes password, touching updatedAt and revoking the tokens', () => {
    const user = makeUser({ password: 'old-hash' });
    expect(user.tokenVersion).toBe(0);

    user.password = 'new-hash';

    expect(user.password).toBe('new-hash');
    expect(user.updatedAt).toBeInstanceOf(Date);
    expect(user.tokenVersion).toBe(1);
  });

  it('only changes the token version on password change or explicit revoke', () => {
    const user = makeUser();

    user.name = 'Other';
    user.disable();
    user.activate();
    expect(user.tokenVersion).toBe(0);

    user.revokeTokens();
    expect(user.tokenVersion).toBe(1);
  });
});
