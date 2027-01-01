import { compare, hash } from 'bcryptjs';
import { injectable } from 'tsyringe';
import { HashComparer } from '@/modules/identity/domain/application/cryptography/hash-comparer';
import { HashGenerator } from '@/modules/identity/domain/application/cryptography/hash-generator';

@injectable()
export class BcryptHasher implements HashGenerator, HashComparer {
  private HASH_SALT_LENGTH = 8;

  hash(plain: string): Promise<string> {
    return hash(plain, this.HASH_SALT_LENGTH);
  }

  compare(plain: string, hash: string): Promise<boolean> {
    return compare(plain, hash);
  }
}
