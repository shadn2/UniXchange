import { getInitials, cn, truncate } from '../lib/utils'

describe('Utils', () => {
  describe('getInitials', () => {
    it('returns initials for full name', () => {
      expect(getInitials('John Doe')).toBe('JD')
    })

    it('returns initials for single name', () => {
      expect(getInitials('John')).toBe('J')
    })

    it('returns first two initials for multiple names', () => {
      // Implementation takes first 2 characters of concatenated initials
      expect(getInitials('John Middle Doe')).toBe('JM')
    })

    it('returns ? for undefined', () => {
      expect(getInitials(undefined)).toBe('?')
    })

    it('returns ? for null', () => {
      expect(getInitials(null)).toBe('?')
    })

    it('returns ? for empty string', () => {
      expect(getInitials('')).toBe('?')
    })
  })

  describe('cn', () => {
    it('merges class names', () => {
      expect(cn('foo', 'bar')).toBe('foo bar')
    })

    it('handles conditional classes', () => {
      expect(cn('foo', false && 'bar', 'baz')).toBe('foo baz')
    })

    it('handles tailwind merge conflicts', () => {
      expect(cn('p-4', 'p-2')).toBe('p-2')
    })

    it('handles undefined values', () => {
      expect(cn('foo', undefined, 'bar')).toBe('foo bar')
    })
  })

  describe('truncate', () => {
    it('returns original string if shorter than maxLength', () => {
      expect(truncate('Hello', 10)).toBe('Hello')
    })

    it('truncates and adds ellipsis', () => {
      expect(truncate('Hello World', 5)).toBe('Hello...')
    })

    it('handles exact length', () => {
      expect(truncate('Hello', 5)).toBe('Hello')
    })

    it('handles empty string', () => {
      expect(truncate('', 10)).toBe('')
    })
  })
})
