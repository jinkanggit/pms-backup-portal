<template>
  <div class="rss-reader-container">
    <!-- 搜索栏 -->
    <el-card class="search-card" shadow="hover">
      <div class="search-header">
        <el-input
          v-model="searchForm.keyword"
          placeholder="搜索文章标题"
          clearable
          style="width: 240px"
          size="small"
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <el-icon><search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" size="small" @click="handleSearch" style="margin-left: 8px">搜索</el-button>
        <el-button size="small" @click="filterExpanded = !filterExpanded">
          {{ filterExpanded ? '收起筛选' : '筛选' }}
          <el-icon style="margin-left: 4px">
            <arrow-up v-if="filterExpanded" />
            <arrow-down v-else />
          </el-icon>
        </el-button>
        <el-button v-if="filterExpanded" size="small" @click="handleReset">重置</el-button>
      </div>
      <div v-show="filterExpanded" class="search-filters">
        <el-form :inline="true" :model="searchForm" class="search-form" size="small">
          <el-form-item label="订阅源">
            <el-select v-model="searchForm.sourceId" placeholder="选择订阅源" clearable filterable style="width: 160px">
              <el-option v-for="item in sourceList" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="文件夹">
            <el-select v-model="searchForm.folderId" placeholder="选择文件夹" clearable filterable style="width: 140px">
              <el-option v-for="item in folderList" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="阅读状态">
            <el-select v-model="searchForm.isRead" placeholder="阅读状态" clearable style="width: 120px">
              <el-option label="已读" :value="true" />
              <el-option label="未读" :value="false" />
            </el-select>
          </el-form-item>
          <el-form-item label="收藏状态">
            <el-select v-model="searchForm.isStarred" placeholder="收藏状态" clearable style="width: 120px">
              <el-option label="已收藏" :value="true" />
              <el-option label="未收藏" :value="false" />
            </el-select>
          </el-form-item>
          <el-form-item label="日期范围">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="YYYY-MM-DD"
              style="width: 260px"
            />
          </el-form-item>
        </el-form>
      </div>
    </el-card>

    <!-- 批量操作行 -->
    <el-card class="action-card" shadow="hover">
      <div class="batch-action-row">
        <div class="action-left">
          <el-button :type="searchForm.isRead === false ? 'danger' : 'default'" size="small" @click="toggleUnreadOnly">
            <el-badge :value="unreadCount" :hidden="unreadCount === 0" class="unread-badge">
              {{ searchForm.isRead === false ? '只看未读 ✓' : '只看未读' }}
            </el-badge>
          </el-button>
          <el-button type="primary" size="small" @click="handleMarkAllRead">全部已读</el-button>
          <el-button type="warning" size="small" @click="handleBatchRead">批量标记已读</el-button>
        </div>
        <div class="action-right">
          <el-tag type="danger" effect="dark" size="small">未读: {{ unreadCount }}</el-tag>
        </div>
      </div>
    </el-card>

    <!-- 文章列表 -->
    <el-card class="table-card" shadow="hover">
      <el-table
        v-loading="loading"
        :data="articleList"
        border
        stripe
        style="width: 100%"
        size="small"
        :row-style="{ height: '48px' }"
        :cell-style="{ padding: '6px 0' }"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="45" align="center" />
        <el-table-column label="标题" min-width="300">
          <template #default="scope">
            <div class="title-cell" @click="openArticle(scope.row)">
              <span v-if="!scope.row.isRead" class="unread-dot" />
              <span v-if="scope.row.isStarred" class="star-icon">★</span>
              <span class="title-text">{{ scope.row.title || '无标题' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="sourceName" label="来源" width="120" align="center" show-overflow-tooltip />
        <el-table-column label="缩略图" width="80" align="center">
          <template #default="scope">
            <el-image
              v-if="scope.row.thumbnailUrl"
              :src="scope.row.thumbnailUrl"
              fit="cover"
              lazy
              style="width: 50px; height: 36px; border-radius: 3px"
              :preview-src-list="[scope.row.thumbnailUrl]"
            >
              <template #error>
                <div class="image-error">图</div>
              </template>
            </el-image>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="publishedAt" label="发布时间" width="150" align="center">
          <template #default="scope">
            <span class="time-text">{{ scope.row.publishedAt || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="scope">
            <div class="action-buttons">
              <el-button size="small" :type="scope.row.isRead ? 'info' : 'success'" @click="handleToggleRead(scope.row)">
                {{ scope.row.isRead ? '标记未读' : '标记已读' }}
              </el-button>
              <el-button size="small" :type="scope.row.isStarred ? 'warning' : 'default'" @click="handleToggleStar(scope.row)">
                {{ scope.row.isStarred ? '取消收藏' : '收藏' }}
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        class="pagination"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        v-model:page-size="pageSize"
        v-model:current-page="currentPage"
        :page-sizes="[10, 20, 50, 100]"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </el-card>

    <!-- 文章详情对话框 -->
    <el-dialog
      :title="currentArticle.title || '文章详情'"
      v-model="detailDialogVisible"
      width="90%"
      top="3vh"
      :close-on-click-modal="false"
    >
      <!-- 工具栏 -->
      <div class="detail-toolbar">
        <div class="toolbar-left">
          <el-button size="small" :type="currentArticle.isRead ? 'info' : 'success'" @click="handleToggleRead(currentArticle)">
            {{ currentArticle.isRead ? '标记未读' : '标记已读' }}
          </el-button>
          <el-button size="small" :type="currentArticle.isStarred ? 'warning' : 'default'" @click="handleToggleStar(currentArticle)">
            {{ currentArticle.isStarred ? '取消收藏' : '收藏' }}
          </el-button>
          <el-button v-if="currentArticle.link" size="small" type="primary" @click="openInBrowser">
            在浏览器中打开
          </el-button>
        </div>
        <div class="toolbar-right">
          <span class="toolbar-label">夜间模式</span>
          <el-switch v-model="darkMode" style="margin-right: 16px" />
          <span class="toolbar-label">字体大小</span>
          <el-select v-model="fontSize" size="small" style="width: 80px">
            <el-option label="小" :value="14" />
            <el-option label="中" :value="16" />
            <el-option label="大" :value="18" />
            <el-option label="特大" :value="20" />
          </el-select>
        </div>
      </div>

      <!-- 文章头部 -->
      <div class="article-header">
        <h2 class="article-title">{{ currentArticle.title }}</h2>
        <div class="article-meta">
          <el-tag size="small" type="info">{{ currentArticle.sourceName || '未知来源' }}</el-tag>
          <span v-if="currentArticle.author" class="meta-item">作者: {{ currentArticle.author }}</span>
          <span class="meta-item">{{ currentArticle.publishedAt }}</span>
          <a v-if="currentArticle.link" :href="currentArticle.link" target="_blank" class="meta-link">原文链接</a>
        </div>
      </div>

      <!-- 文章内容 -->
      <div
        class="article-content-wrapper"
        :class="{ 'dark-mode': darkMode }"
        :style="{ fontSize: fontSize + 'px' }"
      >
        <div class="article-content" v-html="sanitizedContent" />
      </div>
    </el-dialog>
  </div>
</template>

<script>
// Fixing eslint error
import { ElMessage } from 'element-plus'
import { Search, ArrowUp, ArrowDown } from '@element-plus/icons-vue'
import {
  getRssArticleList,
  markArticleAsRead,
  markArticleAsUnread,
  toggleArticleStar,
  batchMarkAsRead,
  getUnreadCount,
  getRssSourceList,
  getRssFolderList
} from '@/api/rss'
import DOMPurify from 'dompurify'

export default {
  name: 'RssArticleReader',
  components: { Search, ArrowUp, ArrowDown },
  data() {
    return {
      filterExpanded: false,
      loading: false,
      articleList: [],
      total: 0,
      currentPage: 1,
      pageSize: 20,
      sourceList: [],
      folderList: [],
      selectedRows: [],
      unreadCount: 0,
      searchForm: {
        keyword: '',
        sourceId: null,
        folderId: null,
        isRead: null,
        isStarred: null
      },
      dateRange: null,
      detailDialogVisible: false,
      currentArticle: {},
      darkMode: false,
      fontSize: 16
    }
  },
  computed: {
    sanitizedContent() {
      return DOMPurify.sanitize(this.currentArticle.content || '', {
        ADD_TAGS: ['iframe'],
        ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling']
      })
    }
  },
  created() {
    this.fetchArticles()
    this.loadSources()
    this.loadFolders()
    this.fetchUnreadCount()
  },
  methods: {
    async fetchArticles() {
      this.loading = true
      try {
        const body = {
          keyword: this.searchForm.keyword || undefined,
          sourceId: this.searchForm.sourceId || undefined,
          folderId: this.searchForm.folderId || undefined,
          isRead: this.searchForm.isRead !== null && this.searchForm.isRead !== '' ? this.searchForm.isRead : undefined,
          isStarred: this.searchForm.isStarred !== null && this.searchForm.isStarred !== '' ? this.searchForm.isStarred : undefined,
          startDate: this.dateRange && this.dateRange[0] ? this.dateRange[0] : undefined,
          endDate: this.dateRange && this.dateRange[1] ? this.dateRange[1] : undefined
        }
        const response = await getRssArticleList({
          body: body,
          page: this.currentPage,
          size: this.pageSize
        })
        const pageResult = response && response.data
        this.articleList = (pageResult && pageResult.result) || []
        this.total = (pageResult && pageResult.totalSize) || 0
      } catch (error) {
        console.error('获取文章列表失败', error)
        ElMessage.error('获取文章列表失败')
      } finally {
        this.loading = false
      }
    },
    async loadSources() {
      try {
        const response = await getRssSourceList({ body: {}, page: 1, size: 999 })
        const data = response && response.data
        this.sourceList = (data && data.result) || []
      } catch (error) {
        console.error('获取订阅源列表失败', error)
      }
    },
    async loadFolders() {
      try {
        const response = await getRssFolderList()
        this.folderList = (response && response.data) || []
      } catch (error) {
        console.error('获取文件夹列表失败', error)
      }
    },
    async fetchUnreadCount() {
      try {
        const response = await getUnreadCount()
        this.unreadCount = (response && response.data) || 0
      } catch (error) {
        console.error('获取未读数失败', error)
      }
    },
    handleSearch() {
      this.currentPage = 1
      this.fetchArticles()
    },
    toggleUnreadOnly() {
      if (this.searchForm.isRead === false) {
        this.searchForm.isRead = null // 显示全部
      } else {
        this.searchForm.isRead = false // 只看未读
      }
      this.currentPage = 1
      this.fetchArticles()
    },
    handleReset() {
      this.searchForm = {
        keyword: '',
        sourceId: null,
        folderId: null,
        isRead: null,
        isStarred: null
      }
      this.dateRange = null
      this.currentPage = 1
      this.fetchArticles()
    },
    handleSizeChange(size) {
      this.pageSize = size
      this.currentPage = 1
      this.fetchArticles()
    },
    handleCurrentChange(page) {
      this.currentPage = page
      this.fetchArticles()
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection
    },
    async openArticle(row) {
      try {
        // 保存文章列表到 sessionStorage 用于相邻文章导航
        sessionStorage.setItem('rss_article_list', JSON.stringify(this.articleList))
        
        // 先标记已读
        if (!row.isRead) {
          await markArticleAsRead(row.id).catch(err => {
            console.error('自动标记已读失败', err)
          })
          this.fetchUnreadCount()
        }
        
        // 跳转到详情页
        this.$router.push({ name: 'RssArticleDetail', params: { id: row.id } })
      } catch (error) {
        console.error('打开文章失败', error)
        ElMessage.error('打开文章失败')
      }
    },
    async handleToggleRead(article) {
      try {
        if (article.isRead) {
          await markArticleAsUnread(article.id).catch(err => {
            console.error('标记未读失败', err)
            throw err
          })
          article.isRead = false
          ElMessage.success('已标记为未读')
        } else {
          await markArticleAsRead(article.id).catch(err => {
            console.error('标记已读失败', err)
            throw err
          })
          article.isRead = true
          ElMessage.success('已标记为已读')
        }
        this.fetchArticles()
        this.fetchUnreadCount()
      } catch (error) {
        ElMessage.error('操作失败')
      }
    },
    async handleToggleStar(article) {
      try {
        await toggleArticleStar(article.id).catch(err => {
          console.error('切换收藏失败', err)
          throw err
        })
        article.isStarred = !article.isStarred
        ElMessage.success(article.isStarred ? '已收藏' : '已取消收藏')
        this.fetchArticles()
      } catch (error) {
        ElMessage.error('操作失败')
      }
    },
    async handleBatchRead() {
      if (this.selectedRows.length === 0) {
        ElMessage.warning('请先选择要标记的文章')
        return
      }
      try {
        const ids = this.selectedRows.map(row => row.id)
        await batchMarkAsRead(ids).catch(err => {
          console.error('批量标记已读失败', err)
          throw err
        })
        ElMessage.success(`已将 ${ids.length} 篇文章标记为已读`)
        this.fetchArticles()
        this.fetchUnreadCount()
      } catch (error) {
        ElMessage.error('批量标记失败')
      }
    },
    async handleMarkAllRead() {
      if (this.articleList.length === 0) {
        ElMessage.warning('当前页没有文章')
        return
      }
      try {
        const ids = this.articleList.map(row => row.id)
        await batchMarkAsRead(ids).catch(err => {
          console.error('全部标记已读失败', err)
          throw err
        })
        ElMessage.success(`已将当前页 ${ids.length} 篇文章标记为已读`)
        this.fetchArticles()
        this.fetchUnreadCount()
      } catch (error) {
        ElMessage.error('标记失败')
      }
    },
    openInBrowser() {
      if (this.currentArticle.link) {
        window.open(this.currentArticle.link, '_blank')
      }
    }
  }
}
</script>

<style scoped>
.rss-reader-container {
  padding: 16px;
}

.search-card {
  margin-bottom: 16px;
}

.search-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-filters {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #EBEEF5;
}

.search-form {
  margin-bottom: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.action-card {
  margin-bottom: 16px;
}

.batch-action-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.action-left {
  display: flex;
  gap: 8px;
}

.action-right {
  display: flex;
  align-items: center;
}

.table-card {
  margin-bottom: 16px;
}

.pagination {
  margin-top: 16px;
  text-align: right;
}

.title-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  overflow: hidden;
}

.title-cell:hover .title-text {
  color: #409EFF;
}

.unread-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #409EFF;
  flex-shrink: 0;
}

.star-icon {
  color: #E6A23C;
  flex-shrink: 0;
  font-size: 14px;
}

.title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #303133;
  font-weight: 500;
}

.time-text {
  font-size: 12px;
  color: #909399;
}

.image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #C0C4CC;
  font-size: 16px;
}

.action-buttons {
  display: flex;
  gap: 4px;
  justify-content: center;
  align-items: center;
}

.detail-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid #EBEEF5;
  margin-bottom: 16px;
}

.toolbar-left {
  display: flex;
  gap: 8px;
  align-items: center;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toolbar-label {
  font-size: 13px;
  color: #606266;
}

.article-header {
  margin-bottom: 20px;
}

.article-title {
  font-size: 22px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 12px 0;
  line-height: 1.4;
}

.article-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  color: #909399;
  font-size: 13px;
}

.meta-item::before {
  content: '\00B7';
  margin-right: 12px;
  color: #DCDFE6;
}

.meta-item:first-of-type::before {
  content: '';
  margin-right: 0;
}

.meta-link {
  color: #409EFF;
  text-decoration: none;
}

.meta-link:hover {
  text-decoration: underline;
}

.article-content-wrapper {
  max-height: 70vh;
  overflow-y: auto;
  padding: 16px 20px;
  border-radius: 4px;
  border: 1px solid #EBEEF5;
  background: #fff;
  transition: all 0.3s;
}

.article-content {
  line-height: 1.8;
  color: #303133;
  word-wrap: break-word;
}

.article-content :deep(p) {
  margin: 0 0 16px 0;
}

.article-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin: 8px 0;
}

.article-content :deep(a) {
  color: #409EFF;
  text-decoration: none;
}

.article-content :deep(a:hover) {
  text-decoration: underline;
}

.article-content :deep(pre) {
  background: #f5f7fa;
  border: 1px solid #EBEEF5;
  border-radius: 4px;
  padding: 12px 16px;
  overflow-x: auto;
  margin: 12px 0;
  font-size: 13px;
  line-height: 1.6;
}

.article-content :deep(code) {
  background: #f5f7fa;
  border-radius: 3px;
  padding: 2px 6px;
  font-size: 13px;
  color: #c7254e;
  font-family: Consolas, Monaco, 'Courier New', monospace;
}

.article-content :deep(pre code) {
  background: transparent;
  padding: 0;
  color: inherit;
}

.article-content :deep(blockquote) {
  border-left: 4px solid #409EFF;
  margin: 12px 0;
  padding: 8px 16px;
  background: #f5f7fa;
  color: #606266;
}

.article-content-wrapper.dark-mode {
  background: #1e1e1e;
  border-color: #333;
}

.dark-mode .article-content {
  color: #d4d4d4;
}

.dark-mode .article-content :deep(a) {
  color: #69b4ff;
}

.dark-mode .article-content :deep(pre) {
  background: #2d2d2d;
  border-color: #444;
  color: #d4d4d4;
}

.dark-mode .article-content :deep(code) {
  background: #2d2d2d;
  color: #e06c75;
}

.dark-mode .article-content :deep(blockquote) {
  background: #2d2d2d;
  border-left-color: #69b4ff;
  color: #aaa;
}

.dark-mode .article-content :deep(table th) {
  background: #2d2d2d;
}

.dark-mode .article-content :deep(table th),
.dark-mode .article-content :deep(table td) {
  border-color: #444;
}

.dark-mode .article-content :deep(img) {
  opacity: 0.9;
}

:deep(.el-table__row) {
  height: 48px;
}

:deep(.el-table__cell) {
  padding: 6px 0;
}

:deep(.el-form-item) {
  margin-bottom: 0;
  margin-right: 16px;
}

:deep(.el-form-item__label) {
  padding-right: 8px;
  line-height: 32px;
}

:deep(.el-card__body) {
  padding: 16px;
}

:deep(.el-dialog__header) {
  padding: 16px 20px;
  border-bottom: 1px solid #EBEEF5;
}

:deep(.el-dialog__body) {
  padding: 16px 20px;
}
</style>
