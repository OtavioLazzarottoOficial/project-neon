import { ValueObject } from '@/core/entities/value-object'

class FakeValueObject extends ValueObject<{ value: string }> {
  static create(value: string) {
    return new FakeValueObject({ value })
  }
}

test('value objects with the same props are equal', () => {
  expect(FakeValueObject.create('a').equals(FakeValueObject.create('a'))).toBe(true)
})

test('value objects with different props are not equal', () => {
  expect(FakeValueObject.create('a').equals(FakeValueObject.create('b'))).toBe(false)
})

test('a value object is not equal to null or undefined', () => {
  const vo = FakeValueObject.create('a')

  expect(vo.equals(null as unknown as FakeValueObject)).toBe(false)
  expect(vo.equals(undefined as unknown as FakeValueObject)).toBe(false)
})
