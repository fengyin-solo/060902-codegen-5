const PORTRAIT_KEYWORDS = {
  romantic: [
    { pattern: /想你|想念|好想你|miss you/gi, label: '思念' },
    { pattern: /我爱你|love you|喜欢你|爱你|爱了/gi, label: '爱意' },
    { pattern: /亲爱的|宝贝|宝宝|亲爱的/gi, label: '亲昵' },
    { pattern: /抱抱|亲亲|么么哒|mua|😘|❤️/gi, label: '亲密' },
    { pattern: /晚安|好梦|good night|安/gi, label: '晚安' },
    { pattern: /早安|早上好|早啊/gi, label: '早安' },
  ],
  family: [
    { pattern: /妈|爸|爸妈|父母/gi, label: '家人' },
    { pattern: /吃饭了吗|回家|到家/gi, label: '关心' },
    { pattern: /注意身体|天冷|多穿点/gi, label: '叮嘱' },
  ],
  friend: [
    { pattern: /兄弟|老铁|哥们|姐们|朋友/gi, label: '友情' },
    { pattern: /出来玩|约|聚会/gi, label: '邀约' },
    { pattern: /哈哈|哈哈哈|笑|笑死/gi, label: '欢乐' },
  ],
  work: [
    { pattern: /收到|好的|收到/gi, label: '工作' },
    { pattern: /会议|开会|汇报/gi, label: '商务' },
    { pattern: /加班|忙|工作/gi, label: '忙碌' },
  ],
  quarrel: [
    { pattern: /对不起|抱歉|sorry|我错了/gi, label: '道歉' },
    { pattern: /生气|不理你|讨厌|哼/gi, label: '情绪' },
    { pattern: /为什么|怎么了|什么意思/gi, label: '质问' },
  ],
  cute: [
    { pattern: /嘤嘤|呜呜|哼唧|呜呜呜/gi, label: '撒娇' },
    { pattern: /啦|呀|呢|嘛|哦/gi, label: '软萌' },
    { pattern: /🥺|😢|😭|🥰/gi, label: '表情' },
  ],
  care: [
    { pattern: /心疼|担心|挂念|照顾好/gi, label: '关心' },
    { pattern: /多喝热水|吃药|看医生/gi, label: '照顾' },
    { pattern: /注意安全|一路顺风/gi, label: '叮嘱' },
  ],
  plans: [
    { pattern: /周末|明天|后天|下次/gi, label: '计划' },
    { pattern: /去|来|见面|约/gi, label: '邀约' },
    { pattern: /电影|吃饭|逛街|玩/gi, label: '活动' },
  ],
}

const RELATIONSHIP_TYPES = [
  { key: 'lover', name: '恋人', minScore: 150, emoji: '💕', desc: 'ta 是你最亲密的人' },
  { key: 'lover_candidate', name: '暧昧对象', minScore: 80, emoji: '💘', desc: '有些特别的感觉' },
  { key: 'close_friend', name: '死党', minScore: 60, emoji: '🤝', desc: '无话不谈的好友' },
  { key: 'family', name: '家人', minScore: 40, emoji: '👨‍👩‍👧', desc: '温暖的家人' },
  { key: 'friend', name: '朋友', minScore: 20, emoji: '👫', desc: '常联系的朋友' },
  { key: 'colleague', name: '同事', minScore: 10, emoji: '💼', desc: '工作伙伴' },
  { key: 'acquaintance', name: '熟人', minScore: 0, emoji: '👋', desc: '偶尔联系' },
]

const COMMUNICATION_STYLES = [
  { key: 'active', name: '主动型', desc: '你总是主动发起对话' },
  { key: 'passive', name: '被动型', desc: 'ta 更主动一些' },
  { key: 'balanced', name: '双向奔赴', desc: '互动很均衡' },
  { key: 'enthusiastic', name: '热情型', desc: '回复很快很积极' },
  { key: 'cold', name: '冷淡型', desc: '回复比较简短' },
]

function analyzeFrequency(conversation) {
  const messages = conversation.messages
  const totalDays = Math.max(1, (conversation.endTime - conversation.startTime) / 86400000)
  const msgPerDay = messages.length / totalDays

  let quickReplies = 0
  let lateNightMsgs = 0
  let morningMsgs = 0
  const activeDays = new Set()
  const hourlyDistribution = {}

  for (let i = 1; i < messages.length; i++) {
    const diff = messages[i].date - messages[i - 1].date
    if (diff < 300000) quickReplies++

    const hour = new Date(messages[i].date).getHours()
    if (hour >= 22 || hour < 2) lateNightMsgs++
    if (hour >= 6 && hour < 9) morningMsgs++

    const day = new Date(messages[i].date).toDateString()
    activeDays.add(day)

    hourlyDistribution[hour] = (hourlyDistribution[hour] || 0) + 1
  }

  const firstMsg = messages[0]
  const lastMsg = messages[messages.length - 1]
  const daysSinceLastMsg = Math.max(1, (Date.now() - lastMsg.date) / 86400000)

  return {
    msgPerDay,
    quickReplies,
    quickReplyRate: messages.length > 1 ? quickReplies / (messages.length - 1) : 0,
    lateNightMsgs,
    morningMsgs,
    activeDays: activeDays.size,
    hourlyDistribution,
    daysSinceLastMsg,
    durationDays: totalDays,
    activityLevel: msgPerDay >= 5 ? 'high' : msgPerDay >= 2 ? 'medium' : 'low',
  }
}

function analyzeDirection(conversation) {
  const messages = conversation.messages

  let sentCount = 0
  let receivedCount = 0
  let sentFirst = 0
  let receivedFirst = 0
  let sentWords = 0
  let receivedWords = 0
  let avgReplyTimeSent = []
  let avgReplyTimeReceived = []
  let lastMsgFrom = null

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i]

    if (msg.isSent) {
      sentCount++
      sentWords += msg.body ? msg.body.length : 0
      if (i === 0 || (i > 0 && messages[i - 1].isSent !== msg.isSent)) {
        sentFirst++
      }
    } else {
      receivedCount++
      receivedWords += msg.body ? msg.body.length : 0
      if (i === 0 || (i > 0 && messages[i - 1].isSent !== msg.isSent)) {
        receivedFirst++
      }
    }

    if (i > 0 && messages[i - 1].isSent !== msg.isSent) {
      const replyTime = msg.date - messages[i - 1].date
      if (msg.isSent) {
        avgReplyTimeSent.push(replyTime)
      } else {
        avgReplyTimeReceived.push(replyTime)
      }
    }

    lastMsgFrom = msg.isSent ? 'me' : 'other'
  }

  const totalCount = sentCount + receivedCount
  const sendRatio = totalCount > 0 ? sentCount / totalCount : 0.5

  const avgReplySent = avgReplyTimeSent.length > 0
    ? avgReplyTimeSent.reduce((a, b) => a + b, 0) / avgReplyTimeSent.length
    : null
  const avgReplyReceived = avgReplyTimeReceived.length > 0
    ? avgReplyTimeReceived.reduce((a, b) => a + b, 0) / avgReplyTimeReceived.length
    : null

  let direction = 'balanced'
  if (sendRatio > 0.6) direction = 'active'
  else if (sendRatio < 0.4) direction = 'passive'

  return {
    sentCount,
    receivedCount,
    sendRatio,
    sentFirst,
    receivedFirst,
    initiationRatio: (sentFirst + receivedFirst) > 0 ? sentFirst / (sentFirst + receivedFirst) : 0.5,
    avgSentWords: sentCount > 0 ? sentWords / sentCount : 0,
    avgReceivedWords: receivedCount > 0 ? receivedWords / receivedCount : 0,
    avgReplySent,
    avgReplyReceived,
    lastMsgFrom,
    direction,
  }
}

function analyzeKeywords(conversation) {
  const messages = conversation.messages
  const categoryHits = {}
  const allHits = []

  for (const msg of messages) {
    if (!msg.body) continue

    for (const [category, keywords] of Object.entries(PORTRAIT_KEYWORDS)) {
      for (const kw of keywords) {
        const matches = msg.body.match(kw.pattern)
        if (matches) {
          if (!categoryHits[category]) {
            categoryHits[category] = { count: 0, keywords: {} }
          }
          categoryHits[category].count += matches.length
          categoryHits[category].keywords[kw.label] = (categoryHits[category].keywords[kw.label] || 0) + matches.length

          allHits.push({
            category,
            label: kw.label,
            count: matches.length,
            isSent: msg.isSent,
          })
        }
      }
    }
  }

  const sortedCategories = Object.entries(categoryHits)
    .map(([key, value]) => ({
      key,
      ...value,
    }))
    .sort((a, b) => b.count - a.count)

  return {
    categories: sortedCategories,
    topCategories: sortedCategories.slice(0, 3),
    allHits,
  }
}

function analyzeEmotionalTone(conversation) {
  const messages = conversation.messages
  let positive = 0
  let negative = 0
  let neutral = 0

  const positivePatterns = [
    /哈哈|开心|高兴|好的|好呀|ok|可以|没问题|棒棒|厉害|爱|喜欢|想|😊|😄|🥰|😘|❤️|💕|✨/gi,
  ]

  const negativePatterns = [
    /生气|讨厌|不理|对不起|抱歉|难过|伤心|😭|😢|😠|😤|哼/gi,
  ]

  for (const msg of messages) {
    if (!msg.body) continue

    let hasPositive = positivePatterns.some(p => p.test(msg.body))
    let hasNegative = negativePatterns.some(p => p.test(msg.body))

    if (hasPositive && !hasNegative) positive++
    else if (hasNegative && !hasPositive) negative++
    else neutral++
  }

  const total = positive + negative + neutral
  return {
    positive,
    negative,
    neutral,
    positiveRate: total > 0 ? positive / total : 0,
    negativeRate: total > 0 ? negative / total : 0,
    tone: positive > negative * 2 ? 'warm' : negative > positive ? 'tense' : 'normal',
  }
}

function determineRelationshipType(freqAnalysis, directionAnalysis, keywordAnalysis, emotionalAnalysis) {
  let score = 0
  let tags = []

  if (keywordAnalysis.categories.find(c => c.key === 'romantic')) {
    score += keywordAnalysis.categories.find(c => c.key === 'romantic').count * 10
  }
  if (keywordAnalysis.categories.find(c => c.key === 'cute')) {
    score += keywordAnalysis.categories.find(c => c.key === 'cute').count * 5
  }
  if (keywordAnalysis.categories.find(c => c.key === 'care')) {
    score += keywordAnalysis.categories.find(c => c.key === 'care').count * 5
  }
  if (keywordAnalysis.categories.find(c => c.key === 'quarrel')) {
    score += keywordAnalysis.categories.find(c => c.key === 'quarrel').count * 3
  }
  if (keywordAnalysis.categories.find(c => c.key === 'family')) {
    score += keywordAnalysis.categories.find(c => c.key === 'family').count * 8
  }
  if (keywordAnalysis.categories.find(c => c.key === 'friend')) {
    score += keywordAnalysis.categories.find(c => c.key === 'friend').count * 4
  }
  if (keywordAnalysis.categories.find(c => c.key === 'work')) {
    score -= keywordAnalysis.categories.find(c => c.key === 'work').count * 3
  }

  if (freqAnalysis.msgPerDay >= 5) score += 30
  else if (freqAnalysis.msgPerDay >= 2) score += 20
  else if (freqAnalysis.msgPerDay >= 1) score += 10

  if (freqAnalysis.quickReplyRate > 0.5) score += 20
  else if (freqAnalysis.quickReplyRate > 0.3) score += 10

  if (freqAnalysis.lateNightMsgs > 5) score += 15
  if (freqAnalysis.morningMsgs > 3) score += 10

  if (directionAnalysis.direction === 'balanced') score += 15
  if (emotionalAnalysis.tone === 'warm') score += 10

  if (emotionalAnalysis.positiveRate > 0.6) score += 15

  const relType = RELATIONSHIP_TYPES.find(t => score >= t.minScore) || RELATIONSHIP_TYPES[RELATIONSHIP_TYPES.length - 1]

  if (keywordAnalysis.categories.find(c => c.key === 'family') && keywordAnalysis.categories.find(c => c.key === 'family').count > 3) {
    const familyType = RELATIONSHIP_TYPES.find(t => t.key === 'family')
    return { ...relType, ...familyType, score }
  }

  if (keywordAnalysis.categories.find(c => c.key === 'work') && keywordAnalysis.categories.find(c => c.key === 'work').count > 5 && score < 60) {
    const workType = RELATIONSHIP_TYPES.find(t => t.key === 'colleague')
    return { ...relType, ...workType, score }
  }

  return { ...relType, score }
}

function generatePortraitDescription(relationship, freqAnalysis, directionAnalysis, keywordAnalysis, emotionalAnalysis) {
  const parts = []

  if (relationship.key === 'lover') {
    parts.push('ta 是你生命中特别的人')
  } else if (relationship.key === 'lover_candidate') {
    parts.push('你们之间有一种特别的化学反应')
  }

  if (freqAnalysis.activityLevel === 'high') {
    parts.push('你们互动频繁')
  } else if (freqAnalysis.activityLevel === 'medium') {
    parts.push('保持着稳定的联系')
  }

  if (directionAnalysis.direction === 'balanced') {
    parts.push('双向奔赴的感觉真好')
  } else if (directionAnalysis.direction === 'active') {
    parts.push('你总是更主动一些')
  } else {
      parts.push('ta 更主动一些')
    }

    if (freqAnalysis.lateNightMsgs > 5) {
      parts.push('常常聊到深夜')
    }
    if (freqAnalysis.morningMsgs > 3) {
      parts.push('早安问候从不缺席')
    }
    if (freqAnalysis.quickReplyRate > 0.5) {
      parts.push('秒回是常态')
    }

    if (emotionalAnalysis.tone === 'warm') {
      parts.push('氛围总是暖暖的')
    }

    const topCategory = keywordAnalysis.topCategories[0]
    if (topCategory) {
      const topKeyword = Object.entries(topCategory.keywords).sort((a, b) => b[1] - a[1])[0]
      if (topKeyword) {
        parts.push(`"${topKeyword[0]}"是高频词`)
      }
    }

    return parts.join('，') + '。'
  }

const portraitDetector = {
  name: 'portrait',
  label: '关系画像检测',
  description: '根据短信频率、关键词和互动方向生成关系画像',

  detect(conversation) {
    if (!conversation.messages || conversation.messages.length < 3) {
      return {
        score: 0,
        tags: [],
        portrait: null,
      }
    }

    const freqAnalysis = analyzeFrequency(conversation)
    const directionAnalysis = analyzeDirection(conversation)
    const keywordAnalysis = analyzeKeywords(conversation)
    const emotionalAnalysis = analyzeEmotionalTone(conversation)
    const relationship = determineRelationshipType(freqAnalysis, directionAnalysis, keywordAnalysis, emotionalAnalysis)
    const description = generatePortraitDescription(relationship, freqAnalysis, directionAnalysis, keywordAnalysis, emotionalAnalysis)

    const tags = []

    if (freqAnalysis.msgPerDay >= 5) tags.push(`高频互动 ×${freqAnalysis.msgPerDay.toFixed(1)}/天`)
    else if (freqAnalysis.msgPerDay >= 2) tags.push(`稳定联系 ×${freqAnalysis.msgPerDay.toFixed(1)}/天`)

    if (freqAnalysis.quickReplyRate > 0.5) tags.push('秒回达人')
    if (freqAnalysis.lateNightMsgs > 5) tags.push(`深夜聊天 ×${freqAnalysis.lateNightMsgs}次`)
    if (freqAnalysis.morningMsgs > 3) tags.push(`早安问候 ×${freqAnalysis.morningMsgs}次`)

    if (directionAnalysis.direction === 'active') tags.push('你更主动')
    else if (directionAnalysis.direction === 'passive') tags.push('ta更主动')
    else tags.push('双向奔赴')

    keywordAnalysis.topCategories.forEach(cat => {
      const topKw = Object.entries(cat.keywords).sort((a, b) => b[1] - a[1])[0]
      if (topKw && topKw[1] > 2) {
        tags.push(`${topKw[0]} ×${topKw[1]}`)
      }
    })

    const portrait = {
      relationship,
      frequency: freqAnalysis,
      direction: directionAnalysis,
      keywords: keywordAnalysis,
      emotion: emotionalAnalysis,
      description,
      topKeywords: keywordAnalysis.allHits
        .reduce((acc, hit) => {
          const existing = acc.find(a => a.label === hit.label)
          if (existing) {
            existing.count += hit.count
          } else {
              acc.push({ ...hit })
            }
            return acc
          }, [])
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
      communicationStyle: determineCommunicationStyle(freqAnalysis, directionAnalysis, emotionalAnalysis),
    }

    return {
      score: relationship.score,
      tags,
      portrait,
    }
  },

  generatePortrait(conversation) {
    return this.detect(conversation).portrait
  },
}

function determineCommunicationStyle(freqAnalysis, directionAnalysis, emotionalAnalysis) {
  const styles = []

  if (directionAnalysis.direction === 'active') {
    styles.push(COMMUNICATION_STYLES.find(s => s.key === 'active'))
  } else if (directionAnalysis.direction === 'passive') {
    styles.push(COMMUNICATION_STYLES.find(s => s.key === 'passive'))
  } else {
    styles.push(COMMUNICATION_STYLES.find(s => s.key === 'balanced'))
  }

  if (freqAnalysis.quickReplyRate > 0.5) {
    styles.push(COMMUNICATION_STYLES.find(s => s.key === 'enthusiastic'))
  }

  if (directionAnalysis.avgSentWords && directionAnalysis.avgSentWords < 10) {
    styles.push(COMMUNICATION_STYLES.find(s => s.key === 'cold'))
  }

  return styles
}

export default portraitDetector
