<template>
  <div class="note-edit-container">
    <el-card class="box-card">
      <template #header>
        <div class="card-header">
          <div class="header-left">
            <el-button text @click="goBack"><el-icon><ArrowLeft /></el-icon> 返回</el-button>
            <span class="header-title">{{ isEdit ? '编辑笔记' : '新建笔记' }}</span>
          </div>
          <div class="header-right">
            <el-button v-if="isEdit" @click="handleConvertToArticle">转为文章</el-button>
            <el-button @click="handleSave">保存</el-button>
            <el-button type="primary" @click="handleSaveAndBack">保存并返回</el-button>
          </div>
        </div>
      </template>

      <div v-loading="loading" class="edit-body">
        <!-- 标题 -->
        <el-input v-model="form.title" placeholder="输入笔记标题..." class="title-input" size="large" />

        <!-- 元信息行 -->
        <div class="meta-row">
          <el-select v-model="form.categoryId" placeholder="选择分类" clearable style="width: 180px" size="small">
            <el-option v-for="c in categoryList" :key="c.categoryId" :label="c.categoryName" :value="c.categoryId" />
          </el-select>
          <el-select v-model="form.tagIdList" multiple placeholder="选择标签" clearable filterable style="width: 300px; margin-left: 12px" size="small">
            <el-option v-for="t in tagList" :key="t.id" :label="t.tagName" :value="t.id" />
          </el-select>
          <el-switch v-model="form.isPinned" active-text="置顶" style="margin-left: 12px" size="small" />
        </div>

        <!-- 摘要 -->
        <el-input v-model="form.summary" placeholder="输入摘要（可选）" type="textarea" :rows="2" class="summary-input" size="small" />

        <!-- 关联事务 -->
        <div v-if="isEdit" class="linked-events">
          <div class="linked-events-header">
            <span class="linked-label">关联事务</span>
            <el-button type="primary" size="small" text @click="showEventDialog = true">+ 添加关联</el-button>
          </div>
          <div class="linked-events-list">
            <el-tag v-for="evt in linkedEvents" :key="evt.eventId" closable size="small" style="margin-right:6px;margin-bottom:4px" @close="handleUnlinkEvent(evt.eventId)">
              {{ evt.eventTitle }}
            </el-tag>
            <span v-if="linkedEvents.length === 0" class="no-events">暂无关联事务</span>
          </div>
        </div>

        <!-- Markdown 编辑器 -->
        <div class="editor-wrapper">
          <MdEditor v-model="form.content" :language="'zh-CN'" :style="{ height: editorHeight }" @onHtmlChanged="onHtmlChanged" />
        </div>
      </div>
    </el-card>

    <!-- 选择事务弹窗 -->
    <el-dialog v-model="showEventDialog" title="选择关联事务" width="500px">
      <el-input v-model="eventSearchKeyword" placeholder="搜索事务标题" clearable style="margin-bottom:12px" />
      <div v-loading="eventDialogLoading" class="event-dialog-list">
        <div v-for="evt in filteredEvents" :key="evt.eventId" class="event-dialog-item" @click="handleLinkEvent(evt)">
          <span class="event-dialog-title">{{ evt.eventTitle }}</span>
          <el-tag size="small" :type="getEventStatusType(evt.status)">{{ evt.status }}</el-tag>
        </div>
        <el-empty v-if="filteredEvents.length === 0 && !eventDialogLoading" description="无可用事务" :image-size="60" />
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { MdEditor } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import { getNoteById, createNote, updateNote, convertToArticle, linkEvent, unlinkEvent } from '@/api/note'
import { findAllCategory } from '@/api/category'
import { tagList as getTagList } from '@/api/tag'
import { eventList as getEventList } from '@/api/event'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'

export default {
  name: 'noteEdit',
  components: { MdEditor, ArrowLeft },
  data() {
    return {
      loading: false,
      isEdit: false,
      form: {
        noteId: null,
        title: '',
        content: '',
        contentHtml: '',
        categoryId: null,
        tagIdList: [],
        summary: '',
        isPinned: false,
        linkedEventIds: []
      },
      categoryList: [],
      tagList: [],
      linkedEvents: [],
      allEvents: [],
      showEventDialog: false,
      eventDialogLoading: false,
      eventSearchKeyword: '',
      editorHeight: '500px'
    }
  },
  computed: {
    filteredEvents() {
      if (!this.eventSearchKeyword) return this.allEvents.filter(e => !this.form.linkedEventIds.includes(e.eventId))
      const kw = this.eventSearchKeyword.toLowerCase()
      return this.allEvents.filter(e => !this.form.linkedEventIds.includes(e.eventId) && e.eventTitle.toLowerCase().includes(kw))
    }
  },
  watch: {
    showEventDialog(val) {
      if (val && this.allEvents.length === 0) {
        this.loadAllEvents()
      }
    }
  },
  created() {
    const noteId = this.$route.params.noteId
    if (noteId) {
      this.isEdit = true
      this.form.noteId = parseInt(noteId)
      this.loadNote()
    }
    this.loadCategories()
    this.loadTags()
    this.calcEditorHeight()
    window.addEventListener('resize', this.calcEditorHeight)
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.calcEditorHeight)
  },
  methods: {
    calcEditorHeight() {
      this.editorHeight = (window.innerHeight - 360) + 'px'
    },
    loadNote() {
      this.loading = true
      getNoteById(this.form.noteId).then(response => {
        const data = response.data || response
        this.form.title = data.title || ''
        this.form.content = data.content || ''
        this.form.contentHtml = data.contentHtml || ''
        this.form.categoryId = data.categoryId || null
        this.form.tagIdList = data.tagIdList || []
        this.form.summary = data.summary || ''
        this.form.isPinned = data.isPinned || false
        this.form.linkedEventIds = data.linkedEventIds || []
        this.loadLinkedEvents()
        this.loading = false
      }).catch(() => {
        this.loading = false
        ElMessage.error('加载笔记失败')
      })
    },
    loadLinkedEvents() {
      if (this.form.linkedEventIds.length === 0) {
        this.linkedEvents = []
        return
      }
      getEventList().then(response => {
        const result = response.data || response
        const allEvts = result.result || result || []
        this.linkedEvents = allEvts.filter(e => this.form.linkedEventIds.includes(e.eventId))
        this.allEvents = allEvts
      }).catch(() => {})
    },
    loadAllEvents() {
      this.eventDialogLoading = true
      getEventList().then(response => {
        const result = response.data || response
        this.allEvents = result.result || result || []
        this.eventDialogLoading = false
      }).catch(() => {
        this.eventDialogLoading = false
      })
    },
    loadCategories() {
      findAllCategory().then(response => {
        this.categoryList = response.data || []
      }).catch(() => {})
    },
    loadTags() {
      getTagList({ body: { page: 1, size: 100 } }).then(response => {
        const result = response.data || response
        const pageResult = result.result || result
        const tags = pageResult.list || pageResult || []
        this.tagList = tags.map(t => ({ id: t.id, tagName: t.tagName }))
      }).catch(() => {})
    },
    onHtmlChanged(html) {
      this.form.contentHtml = html
    },
    handleLinkEvent(evt) {
      linkEvent(this.form.noteId, evt.eventId).then(() => {
        this.form.linkedEventIds.push(evt.eventId)
        this.linkedEvents.push(evt)
        ElMessage.success('已关联事务')
      }).catch(() => ElMessage.error('关联失败'))
    },
    handleUnlinkEvent(eventId) {
      unlinkEvent(this.form.noteId, eventId).then(() => {
        this.form.linkedEventIds = this.form.linkedEventIds.filter(id => id !== eventId)
        this.linkedEvents = this.linkedEvents.filter(e => e.eventId !== eventId)
        ElMessage.success('已取消关联')
      }).catch(() => ElMessage.error('取消关联失败'))
    },
    handleConvertToArticle() {
      ElMessageBox.confirm('将此笔记转为文章草稿？转后可在博客管理中编辑发布。', '转为文章', { type: 'info', confirmButtonText: '转换', cancelButtonText: '取消' }).then(() => {
        convertToArticle(this.form.noteId).then(() => {
          ElMessage.success('已转为文章草稿')
          this.$router.push('/articles/list')
        }).catch(() => ElMessage.error('转换失败'))
      }).catch(() => {})
    },
    getEventStatusType(status) {
      const map = { PENDING: 'info', IN_PROGRESS: 'warning', COMPLETED: 'success', CANCELLED: 'danger', OVERDUE: 'danger' }
      return map[status] || 'info'
    },
    handleSave() {
      if (!this.form.title.trim()) {
        ElMessage.warning('请输入标题')
        return
      }
      const data = { ...this.form }
      if (this.isEdit) {
        updateNote(data).then(() => {
          ElMessage.success('保存成功')
        }).catch(() => ElMessage.error('保存失败'))
      } else {
        createNote(data).then(response => {
          const result = response.data || response
          if (result && result.noteId) {
            this.form.noteId = result.noteId
            this.isEdit = true
          }
          ElMessage.success('创建成功')
        }).catch(() => ElMessage.error('创建失败'))
      }
    },
    handleSaveAndBack() {
      if (!this.form.title.trim()) {
        ElMessage.warning('请输入标题')
        return
      }
      const data = { ...this.form }
      if (this.isEdit) {
        updateNote(data).then(() => {
          ElMessage.success('保存成功')
          this.goBack()
        }).catch(() => ElMessage.error('保存失败'))
      } else {
        createNote(data).then(() => {
          ElMessage.success('创建成功')
          this.goBack()
        }).catch(() => ElMessage.error('创建失败'))
      }
    },
    goBack() {
      this.$router.push('/note/list')
    }
  }
}
</script>

<style scoped>
.note-edit-container {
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
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
}

.header-right {
  display: flex;
  gap: 8px;
}

.edit-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.title-input :deep(.el-input__inner) {
  font-size: 20px;
  font-weight: 600;
  border: none;
  padding: 0;
}

.title-input :deep(.el-input__wrapper) {
  box-shadow: none !important;
  border-bottom: 1px solid #ebeef5;
  border-radius: 0;
}

.meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.summary-input {
  margin-bottom: 4px;
}

.linked-events {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 10px 14px;
}

.linked-events-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.linked-label {
  font-size: 13px;
  color: #606266;
  font-weight: 500;
}

.linked-events-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.no-events {
  font-size: 12px;
  color: #c0c4cc;
}

.event-dialog-list {
  max-height: 400px;
  overflow-y: auto;
}

.event-dialog-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 4px;
  transition: background 0.2s;
}

.event-dialog-item:hover {
  background: #f5f7fa;
}

.event-dialog-title {
  font-size: 13px;
  color: #303133;
}

.editor-wrapper {
  flex: 1;
  min-height: 300px;
}
</style>
