const STORAGE_KEY = 'sms-love-letter-data'
const STORAGE_VERSION = '1.0.0'

const KEYS_TO_PERSIST = [
  'conversations',
  'loveLetters',
  'portraits',
  'anonymousPosts',
]

function serializeData(data) {
  return JSON.stringify({
    version: STORAGE_VERSION,
    timestamp: Date.now(),
    data,
  })
}

function deserializeData(str) {
  try {
    const parsed = JSON.parse(str)
    
    if (parsed.version !== STORAGE_VERSION) {
      console.warn('Storage version mismatch, ignoring old data')
      return null
    }
    
    return parsed.data
  } catch (e) {
    console.error('Failed to deserialize storage data:', e)
    return null
  }
}

function reviveDates(obj) {
  if (!obj) return obj
  
  if (Array.isArray(obj)) {
    return obj.map(item => reviveDates(item))
  }
  
  if (typeof obj === 'object' && obj !== null) {
    const result = {}
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string' && 
          (key === 'date' || key === 'startTime' || key === 'endTime' || key === 'timestamp')) {
        const parsedDate = new Date(value)
        if (!isNaN(parsedDate.getTime())) {
          result[key] = parsedDate.getTime()
        } else {
          result[key] = value
        }
      } else if (typeof value === 'object') {
        result[key] = reviveDates(value)
      } else {
        result[key] = value
      }
    }
    return result
  }
  
  return obj
}

export const storage = {
  save(data) {
    try {
      const toSave = {}
      for (const key of KEYS_TO_PERSIST) {
        if (data[key] !== undefined) {
          toSave[key] = data[key]
        }
      }
      localStorage.setItem(STORAGE_KEY, serializeData(toSave))
    } catch (e) {
      console.error('Failed to save to localStorage:', e)
    }
  },

  load() {
    try {
      const str = localStorage.getItem(STORAGE_KEY)
      if (!str) return null
      
      const data = deserializeData(str)
      return reviveDates(data)
    } catch (e) {
      console.error('Failed to load from localStorage:', e)
      return null
    }
  },

  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch (e) {
      console.error('Failed to clear localStorage:', e)
    }
  },

  hasData() {
    try {
      return !!localStorage.getItem(STORAGE_KEY) !== null
    } catch (e) {
      return false
    }
  }
}

export default storage
