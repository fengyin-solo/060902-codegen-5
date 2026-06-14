<template>
  <div class="portrait-page">
    <div class="page-header" v-if="store.portraits.length > 0">
      <h2>👤 联系人画像</h2>
      <p>基于短信频率、关键词和互动方向，自动生成每位联系人的关系特征</p>
      
      <div class="filter-bar">
        <span class="filter-label">关系类型：</span>
        <button 
          v-for="type in filterTypes" 
          :key="type.value"
          class="filter-btn"
          :class="{ active: filterType === type.value }"
          @click="filterType = type.value"
        >
          {{ type.emoji }} {{ type.label }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="empty-state">
      <div class="loading-spinner"></div>
      <h3>正在加载数据...</h3>
      <p>请稍候，正在恢复您的画像数据</p>
    </div>

    <div v-else-if="store.portraits.length === 0" class="empty-state">
      <div class="icon">👤</div>
      <h3>还没有画像数据</h3>
      <p>先去首页上传短信备份，或者加载演示数据看看效果吧</p>
      <div class="empty-actions">
        <router-link to="/" class="btn btn-primary">去上传</router-link>
        <button v-if="store.hasPersistedData()" @click="retryLoad" class="btn btn-secondary">
          🔄 重新加载本地数据
        </button>
      </div>
    </div>

    <div v-else class="portrait-container">
      <div class="portrait-list">
        <div 
          v-for="(item, idx) in filteredPortraits" 
          :key="item.conversation.id"
          class="portrait-card card"
          :class="{ active: selectedPortrait?.conversation.id === item.conversation.id }"
          @click="selectPortrait(item)"
        >
          <div class="rank-badge">#{{ idx + 1 }}</div>
          <div class="portrait-header">
            <div class="avatar" :class="'avatar-' + item.portrait.relationship.key">
              {{ item.portrait.relationship.emoji }}
            </div>
            <div class="portrait-info">
              <h4>{{ item.conversation.name }}</h4>
              <div class="relationship-tag" :class="'rel-' + item.portrait.relationship.key">
                {{ item.portrait.relationship.name }}
              </div>
            </div>
            <div class="score-circle">
              <svg class="score-svg" viewBox="0 0 36 36">
                <path class="score-bg" d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path class="score-fg" :stroke="getScoreColor(item.portrait.relationship.score)"
                  :stroke-dasharray="getStrokeDasharray(item.portrait.relationship.score)"
                  d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831" />
                <text x="18" y="20.35" class="score-text">{{ item.portrait.relationship.score }}</text>
              </svg>
            </div>
          </div>

          <p class="portrait-desc">{{ item.portrait.description }}</p>

          <div class="portrait-tags">
            <span 
              v-for="tag in item.tags.slice(0, 5)" 
              :key="tag"
              class="tag"
              :class="getTagClass(tag)"
            >
              {{ tag }}
            </span>
          </div>

          <div class="portrait-stats">
            <div class="stat-item">
              <span class="stat-value">{{ item.conversation.messages.length }}</span>
              <span class="stat-label">条消息</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">{{ item.portrait.frequency.msgPerDay.toFixed(1) }}</span>
              <span class="stat-label">条/天</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">{{ formatDuration(item.portrait.frequency.durationDays) }}</span>
              <span class="stat-label">持续</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="selectedPortrait" class="portrait-detail card">
        <div class="detail-header">
          <div class="detail-avatar" :class="'avatar-' + selectedPortrait.portrait.relationship.key">
            {{ selectedPortrait.portrait.relationship.emoji }}
          </div>
          <div class="detail-info">
            <h3>{{ selectedPortrait.conversation.name }}</h3>
            <p>{{ selectedPortrait.portrait.relationship.desc }}</p>
          </div>
          <button class="close-btn" @click="selectedPortrait = null">✕</button>
        </div>

        <div class="detail-section">
          <h4 class="section-title">📊 互动频率分析</h4>
          <div class="freq-grid">
            <div class="freq-item">
              <div class="freq-label">日均消息</div>
              <div class="freq-value">{{ selectedPortrait.portrait.frequency.msgPerDay.toFixed(1) }}</div>
              <div class="freq-bar">
                <div class="freq-bar-fill" :style="{ width: getPercentWidth(selectedPortrait.portrait.frequency.msgPerDay, 20) }"></div>
              </div>
            </div>
            <div class="freq-item">
              <div class="freq-label">秒回率</div>
              <div class="freq-value">{{ (selectedPortrait.portrait.frequency.quickReplyRate * 100).toFixed(0) }}%</div>
              <div class="freq-bar">
                <div class="freq-bar-fill" :style="{ width: getPercentWidth(selectedPortrait.portrait.frequency.quickReplyRate * 100, 100) }"></div>
              </div>
            </div>
            <div class="freq-item">
              <div class="freq-label">活跃天数</div>
              <div class="freq-value">{{ selectedPortrait.portrait.frequency.activeDays }} 天</div>
              <div class="freq-bar">
                <div class="freq-bar-fill" :style="{ width: getPercentWidth(selectedPortrait.portrait.frequency.activeDays, selectedPortrait.portrait.frequency.durationDays) }"></div>
              </div>
            </div>
          </div>

          <div class="hourly-chart">
            <div class="chart-title">⏰ 24小时活跃分布</div>
            <div class="chart-bars">
              <div 
                v-for="hour in 24" 
                :key="hour" 
                class="chart-bar-wrapper"
                :title="`${hour}点: ${selectedPortrait.portrait.frequency.hourlyDistribution[hour] || 0}条`"
              >
                <div 
                  class="chart-bar" 
                  :style="{ height: getChartBarHeight(selectedPortrait.portrait.frequency.hourlyDistribution[hour] || 0) }"
                ></div>
                <span class="chart-label">{{ hour }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="section-title">🔄 互动方向分析</h4>
          <div class="direction-analysis">
            <div class="direction-item">
              <div class="direction-label">你发送</div>
              <div class="direction-value">{{ selectedPortrait.portrait.direction.sentCount }}</div>
              <div class="direction-bar">
                <div 
                  class="direction-bar-sent" 
                  :style="{ width: getPercentWidth(selectedPortrait.portrait.direction.sendRatio * 100, 100) }"
                ></div>
              </div>
            </div>
            <div class="direction-item">
              <div class="direction-label">ta 发送</div>
              <div class="direction-value">{{ selectedPortrait.portrait.direction.receivedCount }}</div>
              <div class="direction-bar">
                <div 
                  class="direction-bar-received" 
                  :style="{ width: getPercentWidth((1 - selectedPortrait.portrait.direction.sendRatio) * 100, 100), marginLeft: 'auto' }"
                ></div>
              </div>
            </div>
            <div class="direction-summary">
              <span class="direction-icon">{{ selectedPortrait.portrait.direction.direction === 'active' ? '👉' : selectedPortrait.portrait.direction.direction === 'passive' ? '👈' : '🤝' }}</span>
              <span>
                {{ selectedPortrait.portrait.direction.direction === 'active' ? '你更主动' : 
                   selectedPortrait.portrait.direction.direction === 'passive' ? 'ta 更主动' : '双向奔赴' }}
              </span>
            </div>
          </div>

          <div class="reply-time">
            <div class="reply-item" v-if="selectedPortrait.portrait.direction.avgReplySent">
              <span class="reply-label">你的平均回复</span>
              <span class="reply-value">{{ formatTime(selectedPortrait.portrait.direction.avgReplySent) }}</span>
            </div>
            <div class="reply-item" v-if="selectedPortrait.portrait.direction.avgReplyReceived">
              <span class="reply-label">ta 的平均回复</span>
              <span class="reply-value">{{ formatTime(selectedPortrait.portrait.direction.avgReplyReceived) }}</span>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="section-title">🔤 关键词分析</h4>
          <div class="keyword-cloud">
            <span 
              v-for="kw in selectedPortrait.portrait.topKeywords" 
              :key="kw.label"
              class="keyword-tag"
              :class="getKeywordClass(kw.category)"
              :style="{ fontSize: getKeywordSize(kw.count) + 'px' }"
            >
              {{ kw.label }} ×{{ kw.count }}
            </span>
          </div>

          <div class="category-stats">
            <div 
              v-for="cat in selectedPortrait.portrait.keywords.categories" 
              :key="cat.key"
              class="category-item"
            >
              <span class="category-name">{{ getCategoryName(cat.key) }}</span>
              <span class="category-count">{{ cat.count }}</span>
            </div>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="section-title">💭 情感基调</h4>
          <div class="emotion-analysis">
            <div class="emotion-item positive">
              <span class="emotion-label">积极</span>
              <span class="emotion-count">{{ selectedPortrait.portrait.emotion.positive }}</span>
              <div class="emotion-bar">
                <div class="emotion-bar-fill" :style="{ width: getPercentWidth(selectedPortrait.portrait.emotion.positiveRate * 100, 100) }"></div>
              </div>
            </div>
            <div class="emotion-item negative">
              <span class="emotion-label">消极</span>
              <span class="emotion-count">{{ selectedPortrait.portrait.emotion.negative }}</span>
              <div class="emotion-bar">
                <div class="emotion-bar-fill" :style="{ width: getPercentWidth(selectedPortrait.portrait.emotion.negativeRate * 100, 100) }"></div>
              </div>
            </div>
            <div class="emotion-item neutral">
              <span class="emotion-label">中性</span>
              <span class="emotion-count">{{ selectedPortrait.portrait.emotion.neutral }}</span>
            </div>
          </div>
          <div class="emotion-summary" :class="'tone-' + selectedPortrait.portrait.emotion.tone">
            <span class="tone-icon">{{ selectedPortrait.portrait.emotion.tone === 'warm' ? '☀️' : selectedPortrait.portrait.emotion.tone === 'tense' ? '⚡' : '🌤️' }}</span>
            <span>{{ selectedPortrait.portrait.emotion.tone === 'warm' ? '氛围温暖' : selectedPortrait.portrait.emotion.tone === 'tense' ? '偶有摩擦' : '平淡自然' }}</span>
          </div>
        </div>

        <div class="detail-section">
          <h4 class="section-title">💬 沟通风格</h4>
          <div class="style-list">
            <div 
              v-for="style in selectedPortrait.portrait.communicationStyle" 
              :key="style.key"
              class="style-item"
            >
              <span class="style-name">{{ style.name }}</span>
              <span class="style-desc">{{ style.desc }}</span>
            </div>
          </div>
        </div>

        <div class="detail-actions">
          <button class="btn btn-secondary" @click="viewConversation(selectedPortrait)">💬 查看对话</button>
        </div>
      </div>
    </div>

    <div v-if="showConversation" class="conversation-modal" @click.self="showConversation = false">
      <div class="modal-content card">
        <div class="modal-header">
          <h3>💬 完整对话 - {{ selectedPortrait?.conversation.name }}</h3>
          <button class="close-btn" @click="showConversation = false">✕</button>
        </div>
        
        <div class="modal-body">
          <div class="full-conversation">
            <div 
              v-for="msg in selectedPortrait?.conversation.messages" 
              :key="msg.id"
              class="chat-message"
              :class="{ sent: msg.isSent, received: msg.isReceived }"
            >
              <div class="chat-avatar">
                {{ msg.isSent ? '👤' : '💑' }}
              </div>
              <div class="chat-content">
                <div class="chat-bubble">
                  {{ msg.body }}
                </div>
                <div class="chat-time">{{ formatDate(msg.date) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { store } from '@/store'

const router = useRouter()
const filterType = ref('all')
const selectedPortrait = ref(null)
const showConversation = ref(false)
const loading = ref(true)

onMounted(() => {
  const ensureDataReady = () => {
    if (store._initialized) {
      loading.value = false
      if (store.portraits.length > 0 && store.selectedPortrait) {
        selectedPortrait.value = store.selectedPortrait
      }
    } else {
      setTimeout(ensureDataReady, 100)
    }
  }
  ensureDataReady()
})

watch(() => store.portraits, () => {
  if (store.portraits.length === 0) {
    selectedPortrait.value = null
  }
}, { deep: true })

const filterTypes = [
  { value: 'all', label: '全部', emoji: '📋' },
  { value: 'lover', label: '恋人', emoji: '💕' },
  { value: 'lover_candidate', label: '暧昧', emoji: '💘' },
  { value: 'close_friend', label: '死党', emoji: '🤝' },
  { value: 'family', label: '家人', emoji: '👨‍👩‍👧' },
  { value: 'friend', label: '朋友', emoji: '👫' },
  { value: 'colleague', label: '同事', emoji: '💼' },
]

const filteredPortraits = computed(() => {
  if (filterType.value === 'all') return store.portraits
  return store.portraits.filter(p => p.portrait.relationship.key === filterType.value)
})

function selectPortrait(item) {
  selectedPortrait.value = item
  store.setSelectedPortrait(item)
}

function getScoreColor(score) {
  if (score >= 150) return '#ff6b6b'
  if (score >= 80) return '#ff8fab'
  if (score >= 40) return '#ffa94d'
  return '#74c0fc'
}

function getStrokeDasharray(score) {
  const maxScore = 300
  const percentage = Math.min(100, (score / maxScore) * 100)
  const circumference = 100
  const dashLength = (percentage / 100) * circumference
  return `${dashLength}, ${circumference}`
}

function getPercentWidth(value, max) {
  return Math.min(100, (value / max) * 100) + '%'
}

function getTagClass(tag) {
  if (tag.includes('想念') || tag.includes('思念')) return 'tag-miss'
  if (tag.includes('晚安')) return 'tag-night'
  if (tag.includes('道歉') || tag.includes('对不起')) return 'tag-sorry'
  if (tag.includes('爱意') || tag.includes('双向奔赴')) return 'tag-love'
  if (tag.includes('争吵') || tag.includes('冤家') || tag.includes('情绪')) return 'tag-quarrel'
  if (tag.includes('撒娇') || tag.includes('可爱') || tag.includes('叠字')) return 'tag-cute'
  if (tag.includes('高频') || tag.includes('秒回') || tag.includes('互动') || tag.includes('稳定')) return 'tag-freq'
  return 'tag'
}

function formatDuration(days) {
  if (days < 1) return '<1天'
  if (days < 30) return `${Math.round(days)}天`
  if (days < 365) return `${Math.round(days / 30)}个月`
  return `${(days / 365).toFixed(1)}年`
}

function formatTime(ms) {
  if (ms < 60000) return `${Math.round(ms / 1000)}秒`
  if (ms < 3600000) return `${Math.round(ms / 60000)}分钟`
  return `${(ms / 3600000).toFixed(1)}小时`
}

function getChartBarHeight(value) {
  const max = Math.max(...Object.values(selectedPortrait.value?.portrait?.frequency?.hourlyDistribution || {}), 1)
  return Math.max(4, (value / max) * 60) + 'px'
}

function getKeywordSize(count) {
  return Math.min(24, 12 + count * 2)
}

function getKeywordClass(category) {
  const classMap = {
    romantic: 'kw-romantic',
    family: 'kw-family',
    friend: 'kw-friend',
    work: 'kw-work',
    quarrel: 'kw-quarrel',
    cute: 'kw-cute',
    care: 'kw-care',
    plans: 'kw-plans',
  }
  return classMap[category] || 'kw-default'
}

function getCategoryName(key) {
  const nameMap = {
    romantic: '💕 浪漫',
    family: '👨‍👩‍👧 家庭',
    friend: '👫 友情',
    work: '💼 工作',
    quarrel: '⚡ 摩擦',
    cute: '🥰 可爱',
    care: '💗 关心',
    plans: '📅 计划',
  }
  return nameMap[key] || key
}

function viewConversation(portrait) {
  selectedPortrait.value = portrait
  store.setSelectedPortrait(portrait)
  showConversation.value = true
}

function retryLoad() {
  loading.value = true
  store._initialized = false
  setTimeout(() => {
    const loaded = store.initFromStorage()
    loading.value = false
    if (!loaded) {
      store.setError('未能加载本地数据，请重新上传')
    }
  }, 500)
}

function formatDate(timestamp) {
  const d = new Date(timestamp)
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hour = d.getHours().toString().padStart(2, '0')
  const minute = d.getMinutes().toString().padStart(2, '0')
  return `${month}/${day} ${hour}:${minute}`
}
</script>

<style scoped>
.portrait-page {
  position: relative;
}

.page-header {
  text-align: center;
  margin-bottom: 2rem;
}

.page-header h2 {
  font-size: 2rem;
  color: var(--love-red);
  margin-bottom: 0.5rem;
}

.page-header > p {
  color: var(--text-light);
  margin-bottom: 1.5rem;
}

.filter-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.filter-label {
  color: var(--text-light);
  margin-right: 0.5rem;
}

.filter-btn {
  padding: 0.5rem 1rem;
  border: 2px solid var(--border);
  background: white;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 0.9rem;
}

.filter-btn:hover {
  border-color: var(--love-pink);
}

.filter-btn.active {
  background: linear-gradient(135deg, var(--love-red), var(--love-pink));
  color: white;
  border-color: transparent;
}

.portrait-container {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

@media (min-width: 1024px) {
  .portrait-container {
    grid-template-columns: 380px 1fr;
    gap: 2rem;
  }
}

.portrait-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-height: 80vh;
  overflow-y: auto;
  padding-right: 0.5rem;
}

@media (min-width: 1024px) {
  .portrait-list {
    position: sticky;
    top: 2rem;
  }
}

.portrait-card {
  position: relative;
  cursor: pointer;
  transition: all 0.3s;
}

.portrait-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(231, 76, 60, 0.15);
}

.portrait-card.active {
  border-color: var(--love-red);
  box-shadow: 0 0 20px rgba(231, 76, 60, 0.2);
}

.rank-badge {
  position: absolute;
  top: -10px;
  left: -10px;
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, var(--love-red), var(--love-pink));
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 0.9rem;
  box-shadow: var(--shadow);
  z-index: 1;
}

.portrait-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.8rem;
  background: var(--bg-light);
  flex-shrink: 0;
}

.avatar-lover { background: linear-gradient(135deg, #ffe5e5, #ffd6e0); }
.avatar-lover_candidate { background: linear-gradient(135deg, #fff3e0, #ffe0b2); }
.avatar-close_friend { background: linear-gradient(135deg, #e8f5e9, #c8e6c9); }
.avatar-family { background: linear-gradient(135deg, #e3f2fd, #bbdefb); }
.avatar-friend { background: linear-gradient(135deg, #f3e5f5, #e1bee7); }
.avatar-colleague { background: linear-gradient(135deg, #eceff1, #cfd8dc); }
.avatar-acquaintance { background: var(--bg-light); }

.portrait-info {
  flex: 1;
  min-width: 0;
}

.portrait-info h4 {
  font-size: 1.1rem;
  margin-bottom: 0.25rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.relationship-tag {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 500;
}

.rel-lover { background: #ffe5e5; color: var(--love-red); }
.rel-lover_candidate { background: #fff3e0; color: var(--secondary); }
.rel-close_friend { background: #e8f5e9; color: #2e7d32; }
.rel-family { background: #e3f2fd; color: #1565c0; }
.rel-friend { background: #f3e5f5; color: #6a1b9a; }
.rel-colleague { background: #eceff1; color: #455a64; }
.rel-acquaintance { background: var(--bg-light); color: var(--text-light); }

.score-circle {
  width: 56px;
  height: 56px;
  flex-shrink: 0;
}

.score-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.score-bg {
  fill: none;
  stroke: var(--border);
  stroke-width: 3;
}

.score-fg {
  fill: none;
  stroke-width: 3;
  stroke-linecap: round;
  transition: stroke-dasharray 0.5s ease;
}

.score-text {
  font-size: 0.6rem;
  fill: var(--text-dark);
  text-anchor: middle;
  font-weight: bold;
}

.portrait-desc {
  color: var(--text-light);
  font-size: 0.9rem;
  margin-bottom: 1rem;
  line-height: 1.5;
}

.portrait-tags {
  margin-bottom: 1rem;
}

.portrait-stats {
  display: flex;
  justify-content: space-around;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}

.stat-item {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 1.2rem;
  font-weight: bold;
  color: var(--love-red);
}

.stat-label {
  font-size: 0.8rem;
  color: var(--text-light);
}

.portrait-detail {
  position: relative;
  height: fit-content;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 2px solid var(--border);
}

.detail-avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.5rem;
  background: var(--bg-light);
}

.detail-info {
  flex: 1;
}

.detail-info h3 {
  font-size: 1.5rem;
  margin-bottom: 0.25rem;
  color: var(--text-dark);
}

.detail-info p {
  color: var(--text-light);
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: var(--bg-light);
  border-radius: 50%;
  cursor: pointer;
  font-size: 1.2rem;
  transition: all 0.3s;
}

.close-btn:hover {
  background: var(--love-red);
  color: white;
}

.detail-section {
  margin-bottom: 2rem;
}

.section-title {
  font-size: 1.1rem;
  margin-bottom: 1rem;
  color: var(--text-dark);
  padding-bottom: 0.5rem;
  border-bottom: 1px dashed var(--border);
}

.freq-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.freq-item {
  text-align: center;
}

.freq-label {
  font-size: 0.85rem;
  color: var(--text-light);
  margin-bottom: 0.25rem;
}

.freq-value {
  font-size: 1.4rem;
  font-weight: bold;
  color: var(--love-red);
  margin-bottom: 0.5rem;
}

.freq-bar {
  height: 6px;
  background: var(--bg-light);
  border-radius: 3px;
  overflow: hidden;
}

.freq-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--love-red), var(--love-pink));
  border-radius: 3px;
  transition: width 0.5s;
}

.hourly-chart {
  background: var(--bg-light);
  border-radius: 12px;
  padding: 1rem;
}

.chart-title {
  font-size: 0.9rem;
  color: var(--text-light);
  margin-bottom: 1rem;
  text-align: center;
}

.chart-bars {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 80px;
  gap: 2px;
}

.chart-bar-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  height: 100%;
  cursor: help;
}

.chart-bar {
  width: 100%;
  background: linear-gradient(180deg, var(--love-pink), var(--love-red));
  border-radius: 2px 2px 0 0;
  min-height: 2px;
  transition: height 0.3s;
}

.chart-label {
  font-size: 0.65rem;
  color: var(--text-light);
  margin-top: 4px;
}

.direction-analysis {
  margin-bottom: 1.5rem;
}

.direction-item {
  margin-bottom: 1rem;
}

.direction-label {
  font-size: 0.9rem;
  color: var(--text-light);
  margin-bottom: 0.25rem;
}

.direction-value {
  font-size: 1.1rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.direction-bar {
  height: 10px;
  background: var(--bg-light);
  border-radius: 5px;
  overflow: hidden;
}

.direction-bar-sent {
  height: 100%;
  background: linear-gradient(90deg, var(--love-red), var(--love-pink));
  border-radius: 5px;
  transition: width 0.5s;
}

.direction-bar-received {
  height: 100%;
  background: linear-gradient(90deg, var(--accent), #ce93d8);
  border-radius: 5px;
  transition: width 0.5s;
}

.direction-summary {
  text-align: center;
  padding: 1rem;
  background: var(--bg-light);
  border-radius: 12px;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.direction-icon {
  font-size: 1.5rem;
}

.reply-time {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.reply-item {
  display: flex;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  background: var(--bg-light);
  border-radius: 8px;
}

.reply-label {
  color: var(--text-light);
}

.reply-value {
  font-weight: bold;
  color: var(--love-red);
}

.keyword-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  justify-content: center;
  padding: 1.5rem;
  background: var(--bg-light);
  border-radius: 12px;
}

.keyword-tag {
  padding: 0.4rem 0.8rem;
  border-radius: 16px;
  font-weight: 500;
  transition: transform 0.2s;
}

.keyword-tag:hover {
  transform: scale(1.1);
}

.kw-romantic { background: #ffe5e5; color: var(--love-red); }
.kw-family { background: #e3f2fd; color: #1565c0; }
.kw-friend { background: #f3e5f5; color: #6a1b9a; }
.kw-work { background: #eceff1; color: #455a64; }
.kw-quarrel { background: #ffebee; color: #c62828; }
.kw-cute { background: #fce4ec; color: #ad1457; }
.kw-care { background: #fff8e1; color: #f57f17; }
.kw-plans { background: #e8f5e9; color: #2e7d32; }
.kw-default { background: var(--bg-light); color: var(--text-dark); }

.category-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 0.5rem;
}

.category-item {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0.75rem;
  background: var(--bg-light);
  border-radius: 8px;
  font-size: 0.9rem;
}

.category-count {
  font-weight: bold;
  color: var(--love-red);
}

.emotion-analysis {
  margin-bottom: 1rem;
}

.emotion-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.emotion-label {
  width: 60px;
  font-size: 0.9rem;
}

.emotion-count {
  width: 40px;
  text-align: right;
  font-weight: bold;
}

.emotion-bar {
  flex: 1;
  height: 8px;
  background: var(--bg-light);
  border-radius: 4px;
  overflow: hidden;
}

.emotion-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.5s;
}

.emotion-item.positive .emotion-bar-fill {
  background: linear-gradient(90deg, #66bb6a, #4caf50);
}

.emotion-item.negative .emotion-bar-fill {
  background: linear-gradient(90deg, #ef5350, #e53935);
}

.emotion-item.neutral {
  padding-left: 0;
  gap: 1rem;
}

.emotion-item.neutral .emotion-count {
  color: var(--text-light);
}

.emotion-summary {
  text-align: center;
  padding: 1rem;
  border-radius: 12px;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.tone-warm { background: #fff8e1; }
.tone-tense { background: #ffebee; }
.tone-normal { background: var(--bg-light); }

.tone-icon {
  font-size: 1.5rem;
}

.style-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.style-item {
  padding: 1rem;
  background: var(--bg-light);
  border-radius: 12px;
  border-left: 4px solid var(--love-pink);
}

.style-name {
  display: block;
  font-weight: bold;
  color: var(--love-red);
  margin-bottom: 0.25rem;
}

.style-desc {
  font-size: 0.9rem;
  color: var(--text-light);
}

.detail-actions {
  text-align: center;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}

.conversation-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 2rem;
}

.modal-content {
  max-width: 600px;
  width: 100%;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border);
}

.modal-header h3 {
  color: var(--love-red);
}

.modal-body {
  overflow-y: auto;
  flex: 1;
}

.full-conversation {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.chat-message {
  display: flex;
  gap: 0.75rem;
}

.chat-message.sent {
  flex-direction: row-reverse;
}

.chat-avatar {
  width: 40px;
  height: 40px;
  background: var(--bg-medium);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.chat-content {
  max-width: 70%;
}

.chat-message.sent .chat-content {
  text-align: right;
}

.chat-bubble {
  display: inline-block;
  padding: 0.75rem 1rem;
  border-radius: 16px;
  background: var(--bg-light);
  margin-bottom: 0.25rem;
}

.chat-message.sent .chat-bubble {
  background: linear-gradient(135deg, var(--love-red), var(--love-pink));
  color: white;
  border-bottom-right-radius: 4px;
}

.chat-message.received .chat-bubble {
  border-bottom-left-radius: 4px;
}

.chat-time {
  font-size: 0.75rem;
  color: var(--text-light);
}

@media (max-width: 768px) {
  .freq-grid {
    grid-template-columns: 1fr;
  }
  
  .reply-time {
    grid-template-columns: 1fr;
  }
  
  .portrait-header {
    flex-wrap: wrap;
  }
  
  .score-circle {
    margin-left: auto;
  }
}
</style>
