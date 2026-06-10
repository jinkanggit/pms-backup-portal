<template>
  <div class="note-container">
    <!-- 左侧目录面板 -->
    <div class="note-sidebar" :style="{ width: sidebarWidth + 'px' }">
      <div class="sidebar-header">
        <span class="sidebar-title">笔记管理</span>
        <el-dropdown trigger="click" @command="handleAddCommand">
          <el-button type="primary" size="small" :icon="Plus">新建</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="note">新建笔记</el-dropdown-item>
              <el-dropdown-item command="folder">新建文件夹</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
      <!-- 搜索框 -->
      <div class="sidebar-search">
        <el-input v-model="searchKeyword" placeholder="搜索笔记..." clearable size="small" @input="handleSearch">
          <template #prefix><el-icon><el-icon-search /></el-icon></template>
        </el-input>
      </div>
      <!-- 目录树 -->
      <div class="sidebar-tree" v-loading="treeLoading">
        <el-tree
          ref="treeRef"
          :data="treeData"
          node-key="key"
          :props="treeProps"
          highlight-current
          :expand-on-click-node="false"
          default-expand-all
          @node-click="handleNodeClick"
          @node-contextmenu="handleContextMenu"
        >
          <template #default="{ data }">
            <span class="tree-node" :class="{ 'is-deleted': false }">
              <el-icon class="tree-node-icon">
                <el-icon-folder v-if="data.type === 'folder'" />
                <el-icon-document v-else />
              </el-icon>
              <span class="tree-node-label">{{ data.label }}</span>
              <span class="tree-node-actions">
                <el-icon v-if="data.type === 'folder'" @click.stop="handleAddSubFolder(data)"><el-icon-plus /></el-icon>
                <el-icon @click.stop="handleRenameNode(data)"><el-icon-edit /></el-icon>
                <el-icon @click.stop="handleDeleteNode(data)"><el-icon-delete /></el-icon>
              </span>
            </span>
          </template>
        </el-tree>
        <el-empty v-if="!treeLoading && treeData.length === 0" description="暂无笔记" :image-size="60" />
      </div>
    </div>

    <!-- 拖拽调整宽度 -->
    <div class="sidebar-resizer" @mousedown="startResize"></div>

    <!-- 右侧编辑面板 -->
    <div class="note-main">
      <!-- 未选中状态 -->
      <div v-if="!currentNote" class="note-empty">
        <el-icon class="empty-icon"><el-icon-notebook /></el-icon>
        <p>选择或新建一个笔记开始编辑</p>
      </div>

      <!-- 编辑状态 -->
      <div v-else class="note-editor">
        <div class="editor-header">
          <el-input v-model="currentNote.title" placeholder="输入笔记标题..." class="title-input" size="large" @blur="handleAutoSave" />
          <div class="editor-actions">
            <el-switch v-model="currentNote.isPinned" active-text="置顶" size="small" @change="handleAutoSave" />
            <el-button size="small" @click="handleConvertToArticle">转为文章</el-button>
            <el-button type="danger" size="small" @click="handleDeleteNote">删除</el-button>
          </div>
        </div>
        <div class="editor-body">
          <MdEditor v-model="currentNote.content" :language="'zh-CN'" :style="{ height: editorHeight }" @onHtmlChanged="onHtmlChanged" @onSave="handleAutoSave" />
        </div>
        <div class="editor-footer">
          <span class="save-status" :class="saveStatus">{{ saveStatusText }}</span>
          <span class="update-time">最后编辑: {{ formatDate(currentNote.updateTime) }}</span>
        </div>
      </div>
    </div>

    <!-- 右键菜单 -->
    <div v-if="contextMenu.visible" class="context-menu" :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }">
      <div v-if="contextMenu.data?.type === 'folder'" class="context-menu-item" @click="handleAddSubFolder(contextMenu.data)">新建子文件夹</div>
      <div v-if="contextMenu.data?.type === 'folder'" class="context-menu-item" @click="handleAddNoteInFolder(contextMenu.data)">新建笔记</div>
      <div class="context-menu-item" @click="handleRenameNode(contextMenu.data)">重命名</div>
      <div class="context-menu-item danger" @click="handleDeleteNode(contextMenu.data)">删除</div>
    </div>
  </div>
</template>

<script>
import { MdEditor } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getFolderTree, createFolder, updateFolder, deleteFolder,
  getNoteById, createNote, updateNote, deleteNote, convertToArticle
} from '@/api/note'

export default {
  name: 'NoteList',
  components: { MdEditor },
  data() {
    return {
      Plus,
      sidebarWidth: 260,
      treeLoading: false,
      treeData: [],
      treeProps: { children: 'children', label: 'label' },
      searchKeyword: '',
      currentNote: null,
      originalContent: '',
      originalTitle: '',
      saveStatus: '',
      saveTimer: null,
      editorHeight: '500px',
      contextMenu: { visible: false, x: 0, y: 0, data: null }
    }
  },
  computed: {
    saveStatusText() {
      if (this.saveStatus === 'saving') return '保存中...'
      if (this.saveStatus === 'saved') return '已保存'
      if (this.saveStatus === 'error') return '保存失败'
      return ''
    }
  },
  created() {
    this.loadTree()
    this.calcEditorHeight()
    window.addEventListener('resize', this.calcEditorHeight)
    document.addEventListener('click', this.hideContextMenu)
    document.addEventListener('keydown', this.handleKeydown)
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.calcEditorHeight)
    document.removeEventListener('click', this.hideContextMenu)
    document.removeEventListener('keydown', this.handleKeydown)
    if (this.saveTimer) clearTimeout(this.saveTimer)
  },
  methods: {
    calcEditorHeight() {
      this.editorHeight = (window.innerHeight - 180) + 'px'
    },
    // ===== 目录树 =====
    async loadTree() {
      this.treeLoading = true
      try {
        const response = await getFolderTree()
        const data = response.data || response || []
        this.treeData = this.addKeys(data)
      } catch (e) {
        console.error('加载目录树失败', e)
      } finally {
        this.treeLoading = false
      }
    },
    addKeys(nodes) {
      return nodes.map(n => {
        n.key = n.type + '_' + n.id
        if (n.children && n.children.length > 0) {
          n.children = this.addKeys(n.children)
        }
        return n
      })
    },
    handleNodeClick(data) {
      if (data.type === 'note') {
        this.loadNote(data.id)
      }
    },
    async loadNote(id) {
      // 自动保存当前笔记
      if (this.currentNote && this.currentNote.noteId) {
        await this.doSave()
      }
      try {
        const response = await getNoteById(id)
        const data = response.data || response
        this.currentNote = {
          noteId: data.noteId,
          title: data.title || '',
          content: data.content || '',
          contentHtml: data.contentHtml || '',
          isPinned: data.isPinned || false,
          folderId: data.folderId,
          sortOrder: data.sortOrder,
          updateTime: data.updateTime
        }
        this.originalContent = this.currentNote.content
        this.originalTitle = this.currentNote.title
        this.saveStatus = 'saved'
      } catch (e) {
        ElMessage.error('加载笔记失败')
      }
    },
    // ===== 新建操作 =====
    handleAddCommand(command) {
      if (command === 'note') this.handleAddNote()
      else if (command === 'folder') this.handleAddFolder()
    },
    async handleAddNote(folderId) {
      // 自动保存当前笔记
      if (this.currentNote && this.currentNote.noteId) {
        await this.doSave()
      }
      try {
        const response = await createNote({
          title: '无标题',
          content: '',
          contentHtml: '',
          isPinned: false,
          folderId: folderId || 0,
          sortOrder: 0
        })
        const data = response.data || response
        this.currentNote = {
          noteId: data.noteId,
          title: data.title || '',
          content: data.content || '',
          contentHtml: data.contentHtml || '',
          isPinned: data.isPinned || false,
          folderId: data.folderId,
          sortOrder: data.sortOrder,
          updateTime: data.updateTime
        }
        this.originalContent = ''
        this.originalTitle = ''
        this.saveStatus = 'saved'
        this.loadTree()
        // 选中新节点
        this.$nextTick(() => {
          this.selectTreeNode('note', data.noteId)
        })
      } catch (e) {
        ElMessage.error('新建笔记失败')
      }
    },
    handleAddNoteInFolder(data) {
      this.handleAddNote(data.id)
      this.hideContextMenu()
    },
    async handleAddFolder(parentId) {
      try {
        const { value } = await ElMessageBox.prompt('请输入文件夹名称', '新建文件夹', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          inputValue: '新文件夹'
        })
        await createFolder(value, parentId || 0)
        ElMessage.success('创建成功')
        this.loadTree()
      } catch (e) {
        if (e !== 'cancel') ElMessage.error('创建失败')
      }
    },
    handleAddSubFolder(data) {
      this.handleAddFolder(data.id)
      this.hideContextMenu()
    },
    // ===== 重命名/删除 =====
    async handleRenameNode(data) {
      this.hideContextMenu()
      try {
        const { value } = await ElMessageBox.prompt('请输入新名称', '重命名', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          inputValue: data.label
        })
        if (data.type === 'folder') {
          await updateFolder(data.id, value)
        } else {
          // 笔记重命名
          if (this.currentNote && this.currentNote.noteId === data.id) {
            this.currentNote.title = value
            await this.doSave()
          } else {
            await updateNote({ noteId: data.id, title: value })
          }
        }
        ElMessage.success('重命名成功')
        this.loadTree()
      } catch (e) {
        if (e !== 'cancel') ElMessage.error('重命名失败')
      }
    },
    async handleDeleteNode(data) {
      this.hideContextMenu()
      try {
        await ElMessageBox.confirm(
          data.type === 'folder' ? '确定删除该文件夹？文件夹下的笔记将移至根目录。' : '确定删除该笔记？',
          '提示',
          { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
        )
        if (data.type === 'folder') {
          await deleteFolder(data.id)
        } else {
          await deleteNote(data.id)
          if (this.currentNote && this.currentNote.noteId === data.id) {
            this.currentNote = null
          }
        }
        ElMessage.success('删除成功')
        this.loadTree()
      } catch (e) {
        if (e !== 'cancel') ElMessage.error('删除失败')
      }
    },
    // ===== 笔记操作 =====
    async handleDeleteNote() {
      try {
        await ElMessageBox.confirm('确定删除该笔记？', '提示', { type: 'warning' })
        await deleteNote(this.currentNote.noteId)
        ElMessage.success('删除成功')
        this.currentNote = null
        this.loadTree()
      } catch (e) {
        if (e !== 'cancel') ElMessage.error('删除失败')
      }
    },
    async handleConvertToArticle() {
      try {
        await ElMessageBox.confirm('将此笔记转为文章草稿？', '转为文章', { type: 'info' })
        await convertToArticle(this.currentNote.noteId)
        ElMessage.success('已转为文章草稿')
      } catch (e) {
        if (e !== 'cancel') ElMessage.error('转换失败')
      }
    },
    // ===== 自动保存 =====
    onHtmlChanged(html) {
      if (this.currentNote) {
        this.currentNote.contentHtml = html
      }
      this.scheduleAutoSave()
    },
    handleAutoSave() {
      this.scheduleAutoSave()
    },
    scheduleAutoSave() {
      if (this.saveTimer) clearTimeout(this.saveTimer)
      this.saveTimer = setTimeout(() => {
        this.doSave()
      }, 2000)
    },
    async doSave() {
      if (!this.currentNote || !this.currentNote.noteId) return
      // 检查是否有变更
      if (this.currentNote.content === this.originalContent && this.currentNote.title === this.originalTitle && this.saveStatus === 'saved') return

      this.saveStatus = 'saving'
      try {
        await updateNote({
          noteId: this.currentNote.noteId,
          title: this.currentNote.title,
          content: this.currentNote.content,
          contentHtml: this.currentNote.contentHtml,
          isPinned: this.currentNote.isPinned
        })
        this.originalContent = this.currentNote.content
        this.originalTitle = this.currentNote.title
        this.saveStatus = 'saved'
        // 更新目录树中的标题
        this.updateTreeNodeLabel(this.currentNote.noteId, this.currentNote.title)
      } catch (e) {
        this.saveStatus = 'error'
      }
    },
    updateTreeNodeLabel(noteId, newLabel) {
      const updateLabel = (nodes) => {
        for (const node of nodes) {
          if (node.type === 'note' && node.id === noteId) {
            node.label = newLabel || '无标题'
            return true
          }
          if (node.children && updateLabel(node.children)) return true
        }
        return false
      }
      updateLabel(this.treeData)
    },
    selectTreeNode(type, id) {
      const key = type + '_' + id
      this.$nextTick(() => {
        if (this.$refs.treeRef) {
          this.$refs.treeRef.setCurrentKey(key)
        }
      })
    },
    // ===== 搜索 =====
    handleSearch() {
      if (!this.searchKeyword.trim()) {
        this.loadTree()
        return
      }
      // 前端过滤树节点
      this.filterTree(this.searchKeyword)
    },
    filterTree(keyword) {
      const kw = keyword.toLowerCase()
      const filter = (nodes) => {
        return nodes.filter(node => {
          if (node.type === 'note') {
            return node.label.toLowerCase().includes(kw)
          }
          // 文件夹：如果子节点有匹配则保留
          if (node.children) {
            node.children = filter(node.children)
            return node.children.length > 0 || node.label.toLowerCase().includes(kw)
          }
          return node.label.toLowerCase().includes(kw)
        })
      }
      this.loadTree().then(() => {
        this.treeData = filter(this.treeData)
      })
    },
    // ===== 右键菜单 =====
    handleContextMenu(event, data) {
      event.preventDefault()
      this.contextMenu = {
        visible: true,
        x: event.clientX,
        y: event.clientY,
        data: data.data || data
      }
    },
    hideContextMenu() {
      this.contextMenu.visible = false
    },
    // ===== 快捷键 =====
    handleKeydown(e) {
      // Ctrl+S 保存
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault()
        this.doSave()
      }
      // Ctrl+N 新建笔记
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault()
        this.handleAddNote()
      }
    },
    // ===== 拖拽调整宽度 =====
    startResize(e) {
      const startX = e.clientX
      const startWidth = this.sidebarWidth
      const onMouseMove = (ev) => {
        const newWidth = startWidth + (ev.clientX - startX)
        if (newWidth >= 180 && newWidth <= 500) {
          this.sidebarWidth = newWidth
        }
      }
      const onMouseUp = () => {
        document.removeEventListener('mousemove', onMouseMove)
        document.removeEventListener('mouseup', onMouseUp)
      }
      document.addEventListener('mousemove', onMouseMove)
      document.addEventListener('mouseup', onMouseUp)
    },
    // ===== 工具方法 =====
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

<style lang="scss" scoped>
.note-container {
  display: flex;
  height: calc(100vh - 60px);
  padding: 15px;
  box-sizing: border-box;
  gap: 0;
}

.note-sidebar {
  background: #fff;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px 0 0 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex-shrink: 0;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.sidebar-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.sidebar-search {
  padding: 8px 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.sidebar-tree {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.tree-node {
  display: flex;
  align-items: center;
  flex: 1;
  font-size: 13px;
  overflow: hidden;

  .tree-node-icon {
    margin-right: 6px;
    color: #909399;
    flex-shrink: 0;
  }

  .tree-node-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tree-node-actions {
    display: none;
    align-items: center;
    gap: 2px;
    margin-left: 8px;
    flex-shrink: 0;

    .el-icon {
      font-size: 14px;
      color: #909399;
      padding: 2px;
      border-radius: 4px;
      cursor: pointer;

      &:hover {
        color: var(--el-color-primary);
        background: var(--el-color-primary-light-9);
      }
    }
  }

  &:hover .tree-node-actions {
    display: flex;
  }
}

.sidebar-resizer {
  width: 4px;
  cursor: col-resize;
  background: var(--el-border-color-lighter);
  transition: background 0.2s;

  &:hover {
    background: var(--el-color-primary);
  }
}

.note-main {
  flex: 1;
  background: #fff;
  border: 1px solid var(--el-border-color-lighter);
  border-left: none;
  border-radius: 0 8px 8px 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.note-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;

  .empty-icon {
    font-size: 64px;
    margin-bottom: 16px;
  }

  p {
    font-size: 14px;
  }
}

.note-editor {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.editor-header {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  gap: 12px;

  .title-input {
    flex: 1;
  }

  .title-input :deep(.el-input__inner) {
    font-size: 18px;
    font-weight: 600;
    border: none;
  }

  .title-input :deep(.el-input__wrapper) {
    box-shadow: none !important;
  }

  .editor-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
}

.editor-body {
  flex: 1;
  overflow: hidden;
}

.editor-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 16px;
  border-top: 1px solid var(--el-border-color-lighter);
  font-size: 12px;
  color: #909399;

  .save-status {
    &.saving { color: var(--el-color-primary); }
    &.saved { color: var(--el-color-success); }
    &.error { color: var(--el-color-danger); }
  }

  .update-time {
    color: #c0c4cc;
  }
}

// 右键菜单
.context-menu {
  position: fixed;
  background: #fff;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  padding: 4px 0;
  z-index: 9999;
  min-width: 140px;
}

.context-menu-item {
  padding: 8px 16px;
  font-size: 13px;
  color: #303133;
  cursor: pointer;

  &:hover {
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
  }

  &.danger {
    color: var(--el-color-danger);
    &:hover {
      background: var(--el-color-danger-light-9);
    }
  }
}
</style>
