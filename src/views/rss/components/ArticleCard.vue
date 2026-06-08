<template>
  <div class="article-card" :class="{ 'is-read': article.isRead, 'is-starred': article.isStarred }">
    <div class="card-header" @click="$emit('click', article)">
      <div class="card-title-row">
        <span v-if="!article.isRead" class="unread-dot" />
        <span class="card-title">{{ article.title || '无标题' }}</span>
        <span v-if="article.isStarred" class="star-icon">★</span>
      </div>
      <div class="card-meta">
        <el-tag size="small" type="info">{{ article.sourceName || '未知来源' }}</el-tag>
        <span v-if="article.author" class="meta-author">{{ article.author }}</span>
        <span class="meta-time">{{ article.publishedAt || '-' }}</span>
      </div>
    </div>
    <div v-if="showSummary && article.summary" class="card-summary" @click="$emit('click', article)">
      {{ stripHtml(article.summary) }}
    </div>
    <div v-if="showThumb && article.thumbnailUrl" class="card-thumb">
      <el-image :src="article.thumbnailUrl" fit="cover" lazy style="width: 100%; height: 120px" :preview-src-list="[article.thumbnailUrl]">
        <template #error>
          <div class="image-error">图</div>
        </template>
      </el-image>
    </div>
    <div class="card-actions">
      <el-button type="primary" link size="small" @click.stop="$emit('toggle-star', article)">
        {{ article.isStarred ? '取消收藏' : '收藏' }}
      </el-button>
      <el-button type="primary" link size="small" @click.stop="$emit('toggle-read', article)">
        {{ article.isRead ? '标记未读' : '标记已读' }}
      </el-button>
      <el-button v-if="article.link" type="primary" link size="small" @click.stop="openLink">
        原文
      </el-button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ArticleCard',
  props: {
    article: {
      type: Object,
      default: () => ({})
    },
    showSummary: {
      type: Boolean,
      default: true
    },
    showThumb: {
      type: Boolean,
      default: false
    }
  },
  emits: ['click', 'toggle-star', 'toggle-read'],
  methods: {
    stripHtml(html) {
      if (!html) return ''
      const tmp = document.createElement('div')
      tmp.innerHTML = html
      const text = tmp.textContent || tmp.innerText || ''
      return text.length > 150 ? text.substring(0, 150) + '...' : text
    },
    openLink() {
      if (this.article.link) {
        window.open(this.article.link, '_blank')
      }
    }
  }
}
</script>

<style scoped>
.article-card {
  border: 1px solid #EBEEF5;
  border-radius: 4px;
  padding: 12px 16px;
  margin-bottom: 8px;
  background: #fff;
  transition: all 0.2s;
}

.article-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.article-card.is-read {
  opacity: 0.7;
}

.article-card.is-starred {
  border-left: 3px solid #E6A23C;
}

.card-header {
  cursor: pointer;
}

.card-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.unread-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #409EFF;
  flex-shrink: 0;
}

.card-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.star-icon {
  color: #E6A23C;
  flex-shrink: 0;
  font-size: 14px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #909399;
}

.meta-author::before {
  content: '·';
  margin-right: 8px;
}

.meta-time::before {
  content: '·';
  margin-right: 8px;
}

.card-summary {
  margin-top: 8px;
  font-size: 13px;
  color: #606266;
  line-height: 1.5;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.card-thumb {
  margin-top: 8px;
}

.image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #C0C4CC;
  font-size: 24px;
}

.card-actions {
  margin-top: 8px;
  display: flex;
  gap: 8px;
}
</style>
