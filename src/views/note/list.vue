<template>
  <div class="note-container">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <span>笔记管理</span>
          <el-button type="primary" size="small" @click="handleAdd">新建笔记</el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-form :inline="true" :model="searchForm" size="small">
          <el-form-item>
            <el-input v-model="searchForm.keyword" placeholder="搜索标题或内容" clearable style="width: 220px" @keyup.enter="handleSearch">
              <template #prefix><el-icon><Search /></el-icon></template>
            </el-input>
          </el-form-item>
          <el-form-item>
            <el-select v-model="searchForm.categoryId" placeholder="选择分类" clearable style="width: 150px">
              <el-option v-for="c in categoryList" :key="c.categoryId" :label="c.categoryName" :value="c.categoryId" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-select v-model="searchForm.tagId" placeholder="选择标签" clearable style="width: 150px">
              <el-option v-for="t in tagList" :key="t.id" :label="t.tagName" :value="t.id" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-form-item>
        </el-form>
      </div>

      <!-- 笔记列表 -->
      <div v-loading="loading" class="note-list">
        <el-empty v-if="noteList.length === 0 && !loading" description="暂无笔记，点击新建开始记录" />
        <div class="note-grid">
          <div v-for="note in noteList" :key="note.noteId" class="note-card" @click="handleEdit(note.noteId)">
            <div class="note-card-header">
              <span class="note-title">
                <el-icon v-if="note.isPinned" style="color:#e6a23c;margin-right:4px"><Star /></el-icon>
                {{ note.title || '无标题' }}
              </span>
              <el-dropdown trigger="click" @command="handleCommand($event, note)" @click.stop>
                <el-icon class="note-more"><MoreFilled /></el-icon>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="edit">编辑</el-dropdown-item>
                    <el-dropdown-item command="pin">{{ note.isPinned ? '取消置顶' : '置顶' }}</el-dropdown-item>
                    <el-dropdown-item command="convert">转为文章</el-dropdown-item>
                    <el-dropdown-item command="delete" divided style="color:#f56c6c">删除</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
            <div class="note-summary">{{ note.summary || '暂无摘要' }}</div>
            <div class="note-footer">
              <div class="note-tags">
                <el-tag v-for="name in (note.tagNameList || []).slice(0, 3)" :key="name" size="small" type="info" style="margin-right:4px">{{ name }}</el-tag>
                <el-tag v-if="(note.tagNameList || []).length > 3" size="small" type="info">+{{ note.tagNameList.length - 3 }}</el-tag>
              </div>
              <span class="note-time">{{ formatDate(note.updateTime) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <div class="pagination-wrapper" v-if="total > 0">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[12, 24, 48]"
          layout="total, sizes, prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script>
import { noteList, deleteNote, convertToArticle, updateNote } from '@/api/note'
import { findAllCategory } from '@/api/category'
import { tagList as getTagList } from '@/api/tag'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Star, MoreFilled } from '@element-plus/icons-vue'

export default {
  name: 'noteList',
  components: { Search, Star, MoreFilled },
  data() {
    return {
      loading: false,
      noteList: [],
      total: 0,
      currentPage: 1,
      pageSize: 12,
      searchForm: {
        keyword: '',
        categoryId: null,
        tagId: null
      },
      categoryList: [],
      tagList: []
    }
  },
  created() {
    this.getList()
    this.loadCategories()
    this.loadTags()
  },
  methods: {
    getList() {
      this.loading = true
      const data = {
        body: {
          keyword: this.searchForm.keyword || undefined,
          categoryId: this.searchForm.categoryId || undefined,
          tagId: this.searchForm.tagId || undefined
        },
        page: this.currentPage,
        size: this.pageSize
      }
      noteList(data).then(response => {
        const result = response.data || response
        this.noteList = result.result || []
        this.total = result.totalSize || 0
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    loadCategories() {
      findAllCategory().then(response => {
        this.categoryList = response.data || []
      }).catch(() => {})
    },
    loadTags() {
      getTagList({}).then(response => {
        const result = response.data || response
        const tags = result.result || result || []
        this.tagList = tags.map(t => ({ id: t.id, tagName: t.tagName }))
      }).catch(() => {})
    },
    handleSearch() {
      this.currentPage = 1
      this.getList()
    },
    handleReset() {
      this.searchForm = { keyword: '', categoryId: null, tagId: null }
      this.currentPage = 1
      this.getList()
    },
    handleAdd() {
      this.$router.push('/note/edit')
    },
    handleEdit(noteId) {
      this.$router.push('/note/edit/' + noteId)
    },
    handleCommand(command, note) {
      if (command === 'edit') {
        this.handleEdit(note.noteId)
      } else if (command === 'pin') {
        updateNote({ noteId: note.noteId, isPinned: !note.isPinned }).then(() => {
          ElMessage.success(note.isPinned ? '已取消置顶' : '已置顶')
          this.getList()
        }).catch(() => ElMessage.error('操作失败'))
      } else if (command === 'convert') {
        ElMessageBox.confirm('将此笔记转为文章草稿？', '提示', { type: 'info' }).then(() => {
          convertToArticle(note.noteId).then(() => {
            ElMessage.success('已转为文章草稿，可在博客管理中查看')
          }).catch(() => ElMessage.error('转换失败'))
        }).catch(() => {})
      } else if (command === 'delete') {
        ElMessageBox.confirm('确定删除此笔记？', '提示', { type: 'warning' }).then(() => {
          deleteNote(note.noteId).then(() => {
            ElMessage.success('删除成功')
            this.getList()
          }).catch(() => ElMessage.error('删除失败'))
        }).catch(() => {})
      }
    },
    handleSizeChange(size) {
      this.pageSize = size
      this.currentPage = 1
      this.getList()
    },
    handlePageChange(page) {
      this.currentPage = page
      this.getList()
    },
    formatDate(dateStr) {
      if (!dateStr) return ''
      const d = new Date(dateStr)
      const now = new Date()
      const diff = now - d
      if (diff < 60000) return '刚刚'
      if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
      if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
      if (diff < 604800000) return Math.floor(diff / 86400000) + '天前'
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    }
  }
}
</script>

<style scoped>
.note-container {
  padding: 15px;
  height: calc(100vh - 60px);
  box-sizing: border-box;
}

.box-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.box-card :deep(.el-card__body) {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-bar {
  margin-bottom: 16px;
}

.note-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.note-card {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  flex-direction: column;
  min-height: 140px;
}

.note-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.note-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.note-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: flex;
  align-items: center;
}

.note-more {
  cursor: pointer;
  color: #909399;
  padding: 4px;
}

.note-more:hover {
  color: #409eff;
}

.note-summary {
  font-size: 13px;
  color: #909399;
  line-height: 1.6;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  margin-bottom: 12px;
}

.note-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.note-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
}

.note-time {
  font-size: 12px;
  color: #c0c4cc;
  white-space: nowrap;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}
</style>
