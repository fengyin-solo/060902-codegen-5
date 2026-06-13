import { reactive } from 'vue'

export const store = reactive({
  conversations: [],
  selectedConversation: null,
  loveLetters: [],
  anonymousPosts: [],
  portraits: [],
  selectedPortrait: null,
  processing: false,
  error: null,

  setConversations(convs) {
    this.conversations = convs
  },

  setLoveLetters(letters) {
    this.loveLetters = letters
  },

  setPortraits(portraits) {
    this.portraits = portraits
  },

  setSelectedConversation(conv) {
    this.selectedConversation = conv
  },

  setSelectedPortrait(portrait) {
    this.selectedPortrait = portrait
  },

  addAnonymousPost(post) {
    this.anonymousPosts.unshift(post)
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
  }
})
