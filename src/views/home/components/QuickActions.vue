<template>
  <div class="quick-actions-wrap" v-loading="loading">
    <!-- 近期待办 -->
    <div class="action-section">
      <div class="section-header">
        <span class="section-title">近期待办</span>
        <span class="section-badge" v-if="upcomingCount > 0">{{ upcomingCount }}项待处理</span>
      </div>

      <div class="upcoming-list" v-if="upcomingEvents.length > 0">
        <div
          v-for="event in upcomingEvents.slice(0, 6)"
          :key="event.id || event.eventId"
          class="upcoming-item"
          @click="handleCompleteEvent(event)"
        >
          <span class="priority-dot" :class="priorityClass(event.priority)"></span>
          <span class="event-title" :title="event.eventTitle">{{ event.eventTitle }}</span>
          <el-tag size="small" :type="priorityTagType(event.priority)" effect="plain" class="priority-tag">
            {{ priorityLabel(event.priority) }}
          </el-tag>
          <span class="event-time">{{ formatEventTime(event.startTime) }}</span>
          <el-icon class="complete-icon" title="点击完成"><el-icon-check /></el-icon>
        </div>
        <div v-if="upcomingEvents.length > 6" class="more-tip">
          等共 {{ upcomingEvents.length }} 项
        </div>
      </div>
      <el-empty v-else description="近期无待办" :image-size="40" />

      <div class="upcoming-summary" v-if="upcomingEvents.length > 0">
        <span>今日: <b>{{ todayCount }}</b>项</span>
        <span>明日: <b>{{ tomorrowCount }}</b>项</span>
        <span>本周: <b>{{ upcomingCount }}</b>项</span>
        <el-button type="primary" link size="small" @click="$router.push('/event/list')">查看全部 →</el-button>
      </div>
    </div>

    <el-divider style="margin: 12px 0;" />

    <!-- 快捷入口 -->
    <div class="action-section">
      <div class="section-title">快捷入口</div>
      <div class="shortcut-grid">
        <div
          v-for="item in shortcuts"
          :key="item.name"
          class="shortcut-item"
          @click="$router.push(item.path)"
        >
          <div class="shortcut-icon" :style="{ background: item.bgColor }">
            <el-icon :size="20" :color="item.iconColor"><component :is="item.icon" /></el-icon>
          </div>
          <span class="shortcut-name">{{ item.name }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { getUpcomingEvents, completeEvent as completeEventApi } from '@/api/event'

export default {
  name: 'QuickActions',
  data() {
    return {
      loading: true,
      upcomingEvents: [],
      shortcuts: [
        { name: '写文章', path: '/articles/add', icon: 'el-icon-edit', bgColor: '#ecf5ff', iconColor: '#409eff' },
        { name: '记笔记', path: '/note/list', icon: 'el-icon-notebook', bgColor: '#f0f9eb', iconColor: '#67c23a' },
        { name: 'RSS阅读', path: '/rss/articles', icon: 'el-icon-reading', bgColor: '#fdf6ec', iconColor: '#e6a23c' },
        { name: '图库', path: '/album/list', icon: 'el-icon-picture', bgColor: '#fef0f0', iconColor: '#f56c6c' },
        { name: '新事务', path: '/event/add', icon: 'el-icon-plus', bgColor: '#f4f4f5', iconColor: '#909399' },
        { name: '书签', path: '/bookmark/list', icon: 'el-icon-collection', bgColor: '#e6faf5', iconColor: '#13ce66' },
        { name: '数据库', path: '/system/database', icon: 'el-icon-coin', bgColor: '#eef5ff', iconColor: '#3375b9' },
        { name: '系统', path: '/system/config', icon: 'el-icon-setting', bgColor: '#f5f7fa', iconColor: '#606266' },
        { name: '目录', path: '/articles/categoryTree', icon: 'el-icon-folder', bgColor: '#fff8e6', iconColor: '#d4a017' },
        { name: '标签', path: '/articles/tagList', icon: 'el-icon-price-tag', bgColor: '#f2e8ff', iconColor: '#9b59b6' },
        { name: 'AI聊天', path: '/ai/chat', icon: 'el-icon-chat-dot-round', bgColor: '#e8f8ff', iconColor: '#0ea5e9' },
        { name: '日历', path: '/event/calendar', icon: 'el-icon-calendar', bgColor: '#fff1f0', iconColor: '#e74c3c' }
      ]
    }
  },
  computed: {
    upcomingCount() {
      return this.upcomingEvents.filter(e => e.status !== 'COMPLETED').length
    },
    todayCount() {
      const today = this.formatDateStr(new Date())
      return this.upcomingEvents.filter(e => e.status !== 'COMPLETED' && this.formatDateStr(e.startTime) === today).length
    },
    tomorrowCount() {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const tomorrowStr = this.formatDateStr(tomorrow)
      return this.upcomingEvents.filter(e => e.status !== 'COMPLETED' && this.formatDateStr(e.startTime) === tomorrowStr).length
    }
  },
  created() {
    this.fetchData()
  },
  methods: {
    fetchData() {
      this.loading = true
      getUpcomingEvents({ days: 7 }).then(res => {
        if (res && res.data) {
          const events = Array.isArray(res.data) ? res.data : []
          this.upcomingEvents = events.filter(e => e.status !== 'COMPLETED' && e.status !== 'CANCELLED')
        }
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    refresh() {
      this.fetchData()
    },
    async handleCompleteEvent(event) {
      try {
        await this.$confirm('确认完成该事务？', '提示', { type: 'info', confirmButtonText: '完成', cancelButtonText: '取消' })
        await completeEventApi(event.id || event.eventId)
        this.$message.success('事务已完成')
        this.fetchData()
      } catch (e) {
        if (e !== 'cancel') this.$message.error('操作失败')
      }
    },
    priorityClass(priority) {
      const map = { URGENT: 'urgent', HIGH: 'high', MEDIUM: 'medium', LOW: 'low' }
      return map[priority] || 'low'
    },
    priorityTagType(val) {
      const map = { URGENT: 'danger', HIGH: 'danger', MEDIUM: 'warning', LOW: 'info' }
      return map[val] || 'info'
    },
    priorityLabel(val) {
      const map = { URGENT: '紧急', HIGH: '高', MEDIUM: '中', LOW: '低' }
      return map[val] || '低'
    },
    formatEventTime(timeStr) {
      if (!timeStr) return ''
      const d = new Date(timeStr)
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const eventDate = new Date(d.getFullYear(), d.getMonth(), d.getDate())
      const diffDays = Math.round((eventDate - today) / 86400000)

      const hours = String(d.getHours()).padStart(2, '0')
      const minutes = String(d.getMinutes()).padStart(2, '0')
      const time = hours + ':' + minutes

      if (diffDays === 0) return '今天 ' + time
      if (diffDays === 1) return '明天 ' + time
      if (diffDays === 2) return '后天 ' + time
      return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + time
    },
    formatDateStr(dateOrStr) {
      if (!dateOrStr) return ''
      const d = dateOrStr instanceof Date ? dateOrStr : new Date(dateOrStr)
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    }
  }
}
</script>

<style scoped lang="scss">
.quick-actions-wrap {
  height: 100%;
  padding: 5px 0;
  overflow-y: auto;
}

.action-section {
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .section-title {
    font-size: 13px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 8px;
  }

  .section-badge {
    font-size: 12px;
    color: #e6a23c;
    background: #fdf6ec;
    padding: 2px 8px;
    border-radius: 10px;
  }
}

// 近期待办列表
.upcoming-list {
  .upcoming-item {
    display: flex;
    align-items: center;
    padding: 6px 8px;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.2s;
    gap: 8px;

    &:hover {
      background: #f5f7fa;

      .complete-icon {
        opacity: 1;
      }
    }

    .priority-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;

      &.urgent { background: #f56c6c; }
      &.high { background: #e6a23c; }
      &.medium { background: #409eff; }
      &.low { background: #67c23a; }
    }

    .event-title {
      flex: 1;
      font-size: 13px;
      color: #303133;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
    }

    .priority-tag {
      flex-shrink: 0;
      transform: scale(0.85);
    }

    .event-time {
      font-size: 11px;
      color: #909399;
      flex-shrink: 0;
      white-space: nowrap;
    }

    .complete-icon {
      flex-shrink: 0;
      color: #67c23a;
      opacity: 0;
      transition: opacity 0.2s;
      font-size: 16px;
    }
  }

  .more-tip {
    text-align: center;
    font-size: 12px;
    color: #909399;
    padding: 4px 0;
  }
}

.upcoming-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #ebeef5;
  font-size: 12px;
  color: #909399;

  b {
    color: #303133;
  }
}

// 快捷入口宫格
.shortcut-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.shortcut-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 4px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: #f5f7fa;
    transform: translateY(-2px);
  }

  .shortcut-icon {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .shortcut-name {
    font-size: 12px;
    color: #606266;
    text-align: center;
  }
}
</style>
