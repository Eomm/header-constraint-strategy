'use strict'
const assert = require('assert')

// find-my-way also calls get() with plain strings while registering routes.
// Only request lookups should be allowed to fall back to another route.
class HeaderWithDefault {
  constructor (value, fallback) {
    this.value = value
    this.fallback = fallback
  }
}

function strictStringStorage () {
  const holder = new Map()
  return {
    get (value) {
      if (value instanceof HeaderWithDefault) {
        return holder.get(value.value) ?? holder.get(value.fallback)
      }
      return holder.get(value)
    },
    set (value, store) {
      holder.set(value, store)
    },
    del (value) {
      holder.delete(value)
    },
    empty () {
      holder.clear()
    }
  }
}

module.exports = function factoryHeaderConstraintStrategy (opts) {
  let name
  let header
  let defaultValue
  let mustMatchWhenDerived = false

  if (typeof opts === 'string') {
    name = opts
    header = opts
  } else if (typeof opts === 'object') {
    name = opts.name || opts.header
    header = opts.header || opts.name
    mustMatchWhenDerived = opts.mustMatchWhenDerived === true
    defaultValue = opts.default
    assert(defaultValue === undefined || typeof defaultValue === 'string', 'The default header value should be a string')
  } else {
    assert(false, 'You must provide a string or an object as argument')
  }

  assert(name && header, 'You must provide a string or an object as argument')

  header = header.toLowerCase()

  return {
    name,
    mustMatchWhenDerived,
    storage: strictStringStorage,
    validate (value) {
      assert(typeof value === 'string', 'The header should be a string')
    },
    deriveConstraint: (req, ctx) => {
      const value = req.headers[header]
      return defaultValue === undefined ? value : new HeaderWithDefault(value, defaultValue)
    }
  }
}
