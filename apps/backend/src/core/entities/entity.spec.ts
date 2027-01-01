import { Entity } from '@/core/entities/entity'
import { UniqueEntityID } from '@/core/entities/unique-entity-id'

class FakeEntity extends Entity<{ name: string }> {
  static create(props: { name: string }, id?: UniqueEntityID) {
    return new FakeEntity(props, id)
  }
}

test('same instance is equal', () => {
  const entity = FakeEntity.create({ name: 'a' })

  expect(entity.equals(entity)).toBe(true)
})

test('different instances with the same id value are equal', () => {
  const a = FakeEntity.create({ name: 'a' }, new UniqueEntityID('id-1'))
  const b = FakeEntity.create({ name: 'b' }, new UniqueEntityID('id-1'))

  expect(a.equals(b)).toBe(true)
})

test('entities with different ids are not equal', () => {
  const a = FakeEntity.create({ name: 'a' })
  const b = FakeEntity.create({ name: 'a' })

  expect(a.equals(b)).toBe(false)
})
