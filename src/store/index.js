import { reactive } from 'vue'
import { storage } from '@/utils/storage'

function persist(store) {
  storage.save({
    conversations: store.conversations,
    loveLetters: store.loveLetters,
    portraits: store.portraits,
    anonymousPosts: store.anonymousPosts,
  })
}

export const store = reactive({
  conversations: [],
  selectedConversation: null,
  loveLetters: [],
  anonymousPosts: [],
  portraits: [],
  selectedPortrait: null,
  processing: false,
  error: null,
  _initialized: false,

  setConversations(convs) {
    this.conversations = convs
    persist(this)
  },

  setLoveLetters(letters) {
    this.loveLetters = letters
    persist(this)
  },

  setPortraits(portraits) {
    this.portraits = portraits
    persist(this)
  },

  setSelectedConversation(conv) {
    this.selectedConversation = conv
  },

  setSelectedPortrait(portrait) {
    this.selectedPortrait = portrait
  },

  addAnonymousPost(post) {
    this.anonymousPosts.unshift(post)
    persist(this)
  },

  setProcessing(val) {
    this.processing = val
  },

  setError(err) {
    this.error = err
  },

  clearAll() {
    this.conversations = []
    this.selectedConversation = null
    this.loveLetters = []
    this.portraits = []
    this.selectedPortrait = null
    this.error = null
    storage.clear()
  },

  initFromStorage() {
    if (this._initialized) return
    
    const saved = storage.load()
    if (saved) {
      if (saved.conversations) this.conversations = saved.conversations
      if (saved.loveLetters) this.loveLetters = saved.loveLetters
      if (saved.portraits) this.portraits = saved.portraits
      if (saved.anonymousPosts) this.anonymousPosts = saved.anonymousPosts
      this._initialized = true
      return true
    }
    
    this._initialized = true
    return false
  },

  hasPersistedData() {
    return storage.hasData()
  }
})
