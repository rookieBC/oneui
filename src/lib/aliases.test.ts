import { describe, expect, it } from 'vitest'

import { aliasName, parseAliases } from './aliases'

describe('parseAliases', () => {
  it('reads a client store shaped like { nodes: [{ id, name }] }', () => {
    const aliases = parseAliases({
      nodes: [
        { id: '1fd9461e1e58e8f693bcfc4a37310180', name: '🇭🇰 日用 专线 香港[0.2]' },
        { id: 'ABCDEF0123456789ABCDEF0123456789', name: '🇸🇬 狮城' },
        { id: 'missing-name' },
      ],
    })

    expect(aliases).toEqual({
      'node-1fd9461e1e58e8f6': '🇭🇰 日用 专线 香港[0.2]',
      'node-abcdef0123456789': '🇸🇬 狮城',
    })
  })

  it('accepts a plain name → label map', () => {
    expect(parseAliases({ 'node-a': 'A 线', 'node-b': '  B 线  ' })).toEqual({
      'node-a': 'A 线',
      'node-b': 'B 线',
    })
  })

  it('ignores non-string values and unknown shapes', () => {
    expect(parseAliases({ a: 1, b: null, c: 'ok' })).toEqual({ c: 'ok' })
    expect(parseAliases('nope')).toEqual({})
    expect(parseAliases(null)).toEqual({})
    expect(parseAliases([{ id: 1, name: 'x' }])).toEqual({})
  })

  it('handles an empty node list', () => {
    expect(parseAliases({ nodes: [] })).toEqual({})
  })
})

describe('aliasName', () => {
  const aliases = { 'node-a': 'A 线' }

  it('maps known names and passes unknown ones through', () => {
    expect(aliasName(aliases, 'node-a')).toBe('A 线')
    expect(aliasName(aliases, 'node-b')).toBe('node-b')
    expect(aliasName(aliases, undefined)).toBeUndefined()
    expect(aliasName({}, 'DIRECT')).toBe('DIRECT')
  })
})
