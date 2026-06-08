<template>
  <div class="bookmark-container">
    <!-- 搜索和操作栏 -->
    <el-card class="search-card" shadow="hover">
      <div class="search-row">
        <el-form :inline="true" :model="searchForm" class="search-form" size="small">
          <el-form-item label="关键词">
            <el-input v-model="searchForm.keyword" placeholder="搜索标题、URL或说明" clearable style="width: 200px" />
          </el-form-item>
          <el-form-item label="标签">
            <el-select v-model="searchForm.tag" placeholder="选择标签" clearable filterable style="width: 150px">
              <el-option v-for="tag in allTags" :key="tag" :label="tag" :value="tag" />
            </el-select>
          </el-form-item>
          <el-form-item label="文件夹">
            <el-tree-select
              v-model="searchForm.folderPath"
              :data="folderTreeData"
              placeholder="选择文件夹"
              clearable
              filterable
              style="width: 180px"
              :render-after-expand="false"
            />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="searchForm.isActive" placeholder="可用性状态" clearable style="width: 120px">
              <el-option label="可用" :value="true" />
              <el-option label="不可用" :value="false" />
            </el-select>
          </el-form-item>
          <el-form-item label="排序">
            <el-select v-model="searchForm.sort" placeholder="排序方式" clearable style="width: 160px">
              <el-option label="添加时间（新→旧）" value="addTime_desc" />
              <el-option label="添加时间（旧→新）" value="addTime_asc" />
              <el-option label="标题（A→Z）" value="title_asc" />
              <el-option label="标题（Z→A）" value="title_desc" />
            </el-select>
          </el-form-item>
          <el-form-item class="search-buttons">
            <el-button type="primary" @click="handleSearch">搜索</el-button>
            <el-button @click="handleReset">重置</el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="operation-row">
        <div class="operation-left">
          <el-button type="success" size="small" @click="handleAdd">新增书签</el-button>
          <el-upload
            :http-request="handleUpload"
            :before-upload="beforeUpload"
            :show-file-list="false"
            name="file"
            accept=".html"
            class="upload-wrapper"
          >
            <el-button type="primary" size="small">导入书签</el-button>
          </el-upload>
          <el-button type="warning" size="small" @click="handleExport">导出书签</el-button>
          <el-button type="info" size="small" :loading="checkLoading" @click="handleBatchCheck">批量检测</el-button>
        </div>
        <div class="operation-right">
          <el-radio-group v-model="viewMode" size="small">
            <el-radio-button value="card">
              <el-icon><Grid /></el-icon>
            </el-radio-button>
            <el-radio-button value="table">
              <el-icon><List /></el-icon>
            </el-radio-button>
          </el-radio-group>
        </div>
      </div>
      <div v-if="selectedRows.length > 0" class="batch-operation-row">
        <div class="batch-info">
          已选择 <strong>{{ selectedRows.length }}</strong> 个书签
        </div>
        <div class="batch-buttons">
          <el-button size="small" type="danger" @click="handleBatchDelete">批量删除</el-button>
          <el-button size="small" type="primary" @click="handleBatchMove">批量移动</el-button>
          <el-button size="small" type="info" @click="handleBatchCheckSelected">批量检测</el-button>
          <el-button size="small" @click="clearSelection">取消选择</el-button>
        </div>
      </div>
      <div v-if="aiProgress.running" class="progress-bar">
        <el-progress :percentage="aiProgress.total > 0 ? Math.round(aiProgress.current / aiProgress.total * 100) : 0" :status="aiProgress.status === 'completed' ? 'success' : ''">
          <span class="progress-text">AI分析进度: {{ aiProgress.current }} / {{ aiProgress.total }}</span>
        </el-progress>
      </div>
      <div v-if="checkProgress.running" class="progress-bar">
        <el-progress :percentage="checkProgress.total > 0 ? Math.round(checkProgress.current / checkProgress.total * 100) : 0" :status="checkProgress.status === 'completed' ? 'success' : ''">
          <span class="progress-text">检测进度: {{ checkProgress.current }} / {{ checkProgress.total }}</span>
        </el-progress>
      </div>
    </el-card>

    <!-- 书签列表 - 卡片视图 -->
    <el-card v-if="viewMode === 'card'" class="content-card" shadow="hover">
      <div v-loading="loading" class="card-grid">
        <div
          v-for="bookmark in bookmarkList"
          :key="bookmark.id"
          class="bookmark-card"
          :class="{ 'card-selected': isSelected(bookmark.id) }"
          @click="handleCardClick(bookmark, $event)"
        >
          <div class="card-checkbox">
            <el-checkbox :model-value="isSelected(bookmark.id)" @click.stop />
          </div>
          <div class="card-favicon">
            <img :src="getFavicon(bookmark.url)" :onerror="handleFaviconError" alt="favicon" />
          </div>
          <div class="card-content">
            <div class="card-title" :title="bookmark.title || bookmark.url">
              {{ bookmark.title || bookmark.url }}
            </div>
            <div v-if="bookmark.aiDescription" class="card-ai-desc" :title="bookmark.aiDescription">
              {{ bookmark.aiDescription }}
            </div>
            <div class="card-meta">
              <span class="card-url" :title="bookmark.url">
                <el-icon><Link /></el-icon>
                {{ truncateUrl(bookmark.url) }}
              </span>
              <span class="card-folder">
                <el-icon><Folder /></el-icon>
                {{ bookmark.folderPath || '根目录' }}
              </span>
            </div>
            <div v-if="bookmark.tags && bookmark.tags.length > 0" class="card-tags">
              <el-tag v-for="tag in bookmark.tags" :key="tag" size="small" class="tag-item">
                {{ tag }}
              </el-tag>
            </div>
            <div class="card-status">
              <el-tag :type="bookmark.isActive ? 'success' : 'danger'" size="small">
                {{ bookmark.isActive ? '可用' : '不可用' }}
              </el-tag>
              <span v-if="bookmark.lastCheckedAt" class="check-time">
                {{ bookmark.lastCheckedAt }}
              </span>
            </div>
          </div>
          <div class="card-actions">
            <el-button
              size="small"
              type="primary"
              link
              @click.stop="handleEdit(bookmark)"
            >
              <el-icon><Edit /></el-icon>
            </el-button>
            <el-button
              size="small"
              type="info"
              link
              @click.stop="handleCheck(bookmark)"
            >
              <el-icon><Refresh /></el-icon>
            </el-button>
            <el-button
              size="small"
              type="danger"
              link
              @click.stop="handleDelete(bookmark)"
            >
              <el-icon><Delete /></el-icon>
            </el-button>
            <el-button
              size="small"
              type="primary"
              link
              @click.stop="openBookmark(bookmark)"
            >
              <el-icon><TopRight /></el-icon>
            </el-button>
            <el-button
              size="small"
              type="warning"
              link
              @click.stop="showVersionHistory(bookmark)"
            >
              <el-icon><Clock /></el-icon>
            </el-button>
          </div>
        </div>
      </div>

      <!-- 分页 -->
      <el-pagination
        class="pagination"
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        v-model:page-size="pageSize"
        v-model:current-page="currentPage"
        :page-sizes="[12, 24, 48, 96]"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </el-card>

    <!-- 书签列表 - 表格视图 -->
    <el-card v-else class="content-card" shadow="hover">
      <el-table
        v-loading="loading"
        :data="bookmarkList"
        border
        stripe
        style="width: 100%"
        size="small"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="网站" width="60" align="center">
          <template #default="scope">
            <img :src="getFavicon(scope.row.url)" :onerror="handleFaviconError" class="favicon-img" alt="favicon" />
          </template>
        </el-table-column>
        <el-table-column label="标题/AI说明" min-width="280">
          <template #default="scope">
            <div class="title-ai-container">
              <div class="title-text">
                <a :href="scope.row.url" target="_blank" class="title-link">
                  {{ scope.row.title || scope.row.url }}
                </a>
              </div>
              <div v-if="scope.row.aiDescription" class="ai-text">{{ scope.row.aiDescription }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="folderPath" label="文件夹" width="150" show-overflow-tooltip>
          <template #default="scope">
            <el-icon><Folder /></el-icon>
            {{ scope.row.folderPath || '根目录' }}
          </template>
        </el-table-column>
        <el-table-column label="标签" min-width="120">
          <template #default="scope">
            <div class="tag-container">
              <el-tag v-for="tag in scope.row.tags" :key="tag" size="small" class="tag-item">
                {{ tag }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.isActive ? 'success' : 'danger'" size="small">
              {{ scope.row.isActive ? '可用' : '不可用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最后检测" width="150" align="center">
          <template #default="scope">
            <span class="time-text">{{ scope.row.lastCheckedAt || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center" fixed="right">
          <template #default="scope">
            <div class="action-buttons">
              <el-button size="small" type="primary" link @click="handleEdit(scope.row)">
                <el-icon><Edit /></el-icon>
              </el-button>
              <el-button size="small" type="warning" link @click="showVersionHistory(scope.row)">
                <el-icon><Clock /></el-icon>
              </el-button>
              <el-button size="small" type="info" link @click="handleCheck(scope.row)">
                <el-icon><Refresh /></el-icon>
              </el-button>
              <el-button size="small" type="danger" link @click="handleDelete(scope.row)">
                <el-icon><Delete /></el-icon>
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

    <!-- 编辑/新增对话框 -->
    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="600px">
      <el-form :model="editForm" label-width="100px" :rules="editRules" ref="editFormRef" class="dialog-form">
        <el-form-item label="URL" prop="url">
          <el-input v-model="editForm.url" placeholder="请输入书签URL" />
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="editForm.title" placeholder="请输入标题（可选，默认使用URL）" />
        </el-form-item>
        <el-form-item label="AI说明">
          <el-input v-model="editForm.aiDescription" type="textarea" :rows="3" placeholder="AI自动生成的说明（可选）" />
        </el-form-item>
        <el-form-item label="文件夹">
          <el-tree-select
            v-model="editForm.folderPath"
            :data="folderTreeData"
            placeholder="选择文件夹"
            clearable
            filterable
            check-strictly
            style="width: 100%"
            :render-after-expand="false"
          />
        </el-form-item>
        <el-form-item label="标签">
          <el-select v-model="editForm.tags" multiple filterable allow-create style="width: 100%" placeholder="选择或输入标签">
            <el-option v-for="tag in allTags" :key="tag" :label="tag" :value="tag" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="saveLoading" @click="handleSave">保存</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 版本历史对话框 -->
    <el-dialog title="版本历史" v-model="versionDialogVisible" width="800px">
      <div v-loading="versionLoading" class="version-history">
        <div v-if="currentBookmark" class="version-header">
          <span class="version-bookmark-title">{{ currentBookmark.title || currentBookmark.url }}</span>
        </div>
        <el-timeline v-if="versionList.length > 0">
          <el-timeline-item
            v-for="version in versionList"
            :key="version.id"
            :timestamp="version.createdAt"
            placement="top"
          >
            <el-card class="version-card">
              <div class="version-info">
                <div class="version-meta">
                  <span class="version-number">v{{ version.versionNumber }}</span>
                  <span class="version-time">{{ version.createdAt }}</span>
                </div>
                <div class="version-content">
                  <div v-if="version.title" class="version-line">
                    <span class="version-label">标题: </span>
                    <span class="version-value">{{ version.title }}</span>
                  </div>
                  <div v-if="version.url" class="version-line">
                    <span class="version-label">URL: </span>
                    <span class="version-value url-value">{{ version.url }}</span>
                  </div>
                  <div v-if="version.folderPath" class="version-line">
                    <span class="version-label">文件夹: </span>
                    <span class="version-value">{{ version.folderPath }}</span>
                  </div>
                </div>
                <div class="version-actions">
                  <el-button size="small" type="primary" @click="compareVersion(version)">
                    <el-icon><DocumentCopy /></el-icon>
                    对比
                  </el-button>
                  <el-button size="small" type="warning" @click="restoreVersion(version)">
                    <el-icon><RefreshLeft /></el-icon>
                    恢复
                  </el-button>
                </div>
              </div>
            </el-card>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="暂无版本历史" />
      </div>
    </el-dialog>

    <!-- 批量移动对话框 -->
    <el-dialog title="批量移动书签" v-model="moveDialogVisible" width="500px">
      <el-form label-width="100px">
        <el-form-item label="目标文件夹">
          <el-tree-select
            v-model="targetFolderPath"
            :data="folderTreeData"
            placeholder="选择目标文件夹"
            clearable
            filterable
            check-strictly
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="moveDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="moveLoading" @click="confirmBatchMove">确定移动</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { Grid, List, Link as ElLinkIcon, Folder, Edit, Delete, Refresh, Clock, TopRight, DocumentCopy, RefreshLeft } from '@element-plus/icons-vue'
import {
  getBookmarkList,
  updateBookmark,
  createBookmark,
  deleteBookmark,
  checkBookmark,
  batchCheckBookmarks,
  getAllTags,
  getAllFolders,
  exportBookmarks,
  importBookmarks,
  getAiProgress,
  getCheckProgress,
  getVersionList
} from '@/api/bookmark'

export default {
  name: 'BookmarkList',
  components: { 
    Grid, 
    List, 
    // eslint-disable-next-line vue/no-reserved-component-names
    Link: ElLinkIcon, 
    Folder, 
    Edit, 
    Delete, 
    Refresh, 
    Clock, 
    TopRight, 
    DocumentCopy, 
    RefreshLeft 
  },
  data() {
    return {
      loading: false,
      bookmarkList: [],
      total: 0,
      currentPage: 1,
      pageSize: 12,
      allTags: [],
      allFolders: [],
      folderTreeData: [],
      selectedRows: [],
      searchForm: {
        keyword: '',
        tag: '',
        folderPath: '',
        isActive: null,
        sort: 'addTime_desc'
      },
      viewMode: 'card',
      dialogVisible: false,
      dialogTitle: '编辑书签',
      isEdit: false,
      editRules: {
        url: [{ required: true, message: '请输入书签URL', trigger: 'blur' }]
      },
      editForm: {
        id: null,
        title: '',
        url: '',
        aiDescription: '',
        folderPath: '',
        tags: []
      },
      aiProgress: { current: 0, total: 0, running: false, status: 'idle' },
      checkProgress: { current: 0, total: 0, running: false, status: 'idle' },
      aiProgressTimer: null,
      checkProgressTimer: null,
      checkLoading: false,
      saveLoading: false,
      versionDialogVisible: false,
      versionLoading: false,
      versionList: [],
      currentBookmark: null,
      moveDialogVisible: false,
      moveLoading: false,
      targetFolderPath: ''
    }
  },
  beforeUnmount() {
    if (this.aiProgressTimer) clearInterval(this.aiProgressTimer)
    if (this.checkProgressTimer) clearInterval(this.checkProgressTimer)
  },
  created() {
    this.fetchBookmarks()
    this.fetchTags()
    this.fetchFolders()
  },
  methods: {
    getFavicon(url) {
      try {
        const domain = new URL(url).hostname
        return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
      } catch (e) {
        return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23409eff" width="100" height="100" rx="10"/><text x="50" y="65" font-size="50" text-anchor="middle" fill="white">📎</text></svg>'
      }
    },
    handleFaviconError(e) {
      e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23909399" width="100" height="100" rx="10"/><text x="50" y="65" font-size="50" text-anchor="middle" fill="white">📎</text></svg>'
    },
    truncateUrl(url, maxLength = 40) {
      if (!url) return ''
      if (url.length <= maxLength) return url
      try {
        const domain = new URL(url).hostname
        return domain.length <= maxLength ? domain : domain.substring(0, maxLength - 3) + '...'
      } catch (e) {
        return url.substring(0, maxLength - 3) + '...'
      }
    },
    buildFolderTree() {
      const tree = []
      const map = {}
      const folders = [...this.allFolders].sort()
      folders.forEach(path => {
        const parts = path.split('/').filter(p => p)
        let current = tree
        let currentPath = ''
        parts.forEach((part) => {
          currentPath = currentPath ? `${currentPath}/${part}` : part
          if (!map[currentPath]) {
            const node = {
              label: part,
              value: currentPath,
              children: []
            }
            map[currentPath] = node
            current.push(node)
          }
          current = map[currentPath].children
        })
      })
      return tree
    },
    async fetchBookmarks() {
      this.loading = true
      try {
        const response = await getBookmarkList({
          body: this.searchForm,
          page: this.currentPage,
          size: this.pageSize
        })
        if (response && response.data) {
          this.bookmarkList = response.data.result || []
          this.total = response.data.totalSize || 0
        }
      } catch (error) {
        ElMessage.error('获取书签列表失败')
      } finally {
        this.loading = false
      }
    },
    async fetchTags() {
      try {
        const response = await getAllTags()
        if (response && response.data) {
          this.allTags = response.data || []
        }
      } catch (error) {
        console.error('获取标签失败', error)
      }
    },
    async fetchFolders() {
      try {
        const response = await getAllFolders()
        if (response && response.data) {
          this.allFolders = response.data || []
          this.folderTreeData = this.buildFolderTree()
        }
      } catch (error) {
        console.error('获取文件夹失败', error)
      }
    },
    handleSearch() {
      this.currentPage = 1
      this.fetchBookmarks()
    },
    handleReset() {
      this.searchForm = {
        keyword: '',
        tag: '',
        folderPath: '',
        isActive: null,
        sort: 'addTime_desc'
      }
      this.currentPage = 1
      this.fetchBookmarks()
    },
    handleSizeChange(size) {
      this.pageSize = size
      this.currentPage = 1
      this.fetchBookmarks()
    },
    handleCurrentChange(page) {
      this.currentPage = page
      this.fetchBookmarks()
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection
    },
    handleCardClick(bookmark, event) {
      if (event.target.closest('.el-checkbox') || event.target.closest('.card-actions')) {
        return
      }
      const index = this.selectedRows.findIndex(r => r.id === bookmark.id)
      if (index > -1) {
        this.selectedRows.splice(index, 1)
      } else {
        this.selectedRows.push(bookmark)
      }
    },
    isSelected(id) {
      return this.selectedRows.some(r => r.id === id)
    },
    clearSelection() {
      this.selectedRows = []
    },
    handleEdit(row) {
      this.isEdit = true
      this.dialogTitle = '编辑书签'
      this.editForm = {
        id: row.id,
        title: row.title,
        url: row.url,
        aiDescription: row.aiDescription || '',
        folderPath: row.folderPath || '',
        tags: row.tags || []
      }
      this.dialogVisible = true
    },
    handleAdd() {
      this.isEdit = false
      this.dialogTitle = '新增书签'
      this.editForm = {
        id: null,
        title: '',
        url: '',
        aiDescription: '',
        folderPath: '',
        tags: []
      }
      this.dialogVisible = true
    },
    async handleSave() {
      this.$refs.editFormRef.validate(async (valid) => {
        if (!valid) return
        this.saveLoading = true
        try {
          if (this.isEdit) {
            await updateBookmark(this.editForm)
          } else {
            await createBookmark(this.editForm)
          }
          ElMessage.success(this.isEdit ? '保存成功' : '新增成功')
          this.dialogVisible = false
          this.fetchBookmarks()
          this.fetchFolders()
        } catch (error) {
          ElMessage.error(this.isEdit ? '保存失败' : '新增失败')
        } finally {
          this.saveLoading = false
        }
      })
    },
    async handleDelete(row) {
      try {
        await ElMessageBox.confirm('确定要删除这个书签吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        await deleteBookmark(row.id)
        ElMessage.success('删除成功')
        this.fetchBookmarks()
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('删除失败')
        }
      }
    },
    async handleCheck(row) {
      try {
        this.checkLoading = true
        this.checkProgress = { current: 0, total: 1, running: true, status: 'running' }

        const timeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('检测超时（5秒）')), 5000)
        )

        const checkPromise = checkBookmark(row.id)
        await Promise.race([checkPromise, timeout])

        ElMessage.success('检测完成')
        this.checkProgress = { current: 1, total: 1, running: false, status: 'completed' }
        this.fetchBookmarks()
      } catch (error) {
        ElMessage.error(error.message || '检测失败')
        this.checkProgress = { current: 0, total: 0, running: false, status: 'failed' }
      } finally {
        this.checkLoading = false
      }
    },
    async handleBatchCheck() {
      try {
        await ElMessageBox.confirm('确定要批量检测所有书签的可用性吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })

        this.checkLoading = true
        this.startCheckProgressPolling()

        await batchCheckBookmarks()
        ElMessage.success('批量检测任务已提交')
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('批量检测失败')
          this.stopCheckProgressPolling()
          this.checkLoading = false
        }
      }
    },
    async handleBatchCheckSelected() {
      if (this.selectedRows.length === 0) {
        ElMessage.warning('请先选择要检测的书签')
        return
      }
      try {
        await ElMessageBox.confirm(`确定要检测选中的 ${this.selectedRows.length} 个书签吗？`, '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        for (const row of this.selectedRows) {
          try {
            await checkBookmark(row.id)
          } catch (e) {
            console.error('检测失败', e)
          }
        }
        ElMessage.success('批量检测完成')
        this.fetchBookmarks()
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('批量检测失败')
        }
      }
    },
    async handleBatchDelete() {
      if (this.selectedRows.length === 0) {
        ElMessage.warning('请先选择要删除的书签')
        return
      }
      try {
        await ElMessageBox.confirm(`确定要删除选中的 ${this.selectedRows.length} 个书签吗？`, '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        for (const row of this.selectedRows) {
          try {
            await deleteBookmark(row.id)
          } catch (e) {
            console.error('删除失败', e)
          }
        }
        ElMessage.success('批量删除成功')
        this.selectedRows = []
        this.fetchBookmarks()
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('批量删除失败')
        }
      }
    },
    handleBatchMove() {
      if (this.selectedRows.length === 0) {
        ElMessage.warning('请先选择要移动的书签')
        return
      }
      this.targetFolderPath = ''
      this.moveDialogVisible = true
    },
    async confirmBatchMove() {
      if (!this.targetFolderPath) {
        ElMessage.warning('请选择目标文件夹')
        return
      }
      this.moveLoading = true
      try {
        for (const row of this.selectedRows) {
          try {
            await updateBookmark({
              id: row.id,
              folderPath: this.targetFolderPath
            })
          } catch (e) {
            console.error('移动失败', e)
          }
        }
        ElMessage.success('批量移动成功')
        this.moveDialogVisible = false
        this.selectedRows = []
        this.fetchBookmarks()
      } catch (error) {
        ElMessage.error('批量移动失败')
      } finally {
        this.moveLoading = false
      }
    },
    openBookmark(bookmark) {
      if (bookmark.url) {
        window.open(bookmark.url, '_blank')
      }
    },
    async showVersionHistory(bookmark) {
      this.currentBookmark = bookmark
      this.versionDialogVisible = true
      this.versionLoading = true
      try {
        const response = await getVersionList({
          body: null,
          page: 1,
          size: 50
        })
        if (response && response.data) {
          this.versionList = (response.data.result || []).filter(v => v.bookmarkId === bookmark.id)
        }
      } catch (error) {
        ElMessage.error('获取版本历史失败')
      } finally {
        this.versionLoading = false
      }
    },
    // eslint-disable-next-line no-unused-vars
    compareVersion(version) {
      ElMessage.info('对比功能开发中...')
    },
    async restoreVersion(version) {
      try {
        await ElMessageBox.confirm('确定要恢复到此版本吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        await updateBookmark({
          id: version.bookmarkId,
          title: version.title,
          url: version.url,
          folderPath: version.folderPath
        })
        ElMessage.success('恢复成功')
        this.versionDialogVisible = false
        this.fetchBookmarks()
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('恢复失败')
        }
      }
    },
    async handleExport() {
      try {
        const response = await exportBookmarks(this.searchForm)
        if (response && response.data) {
          const blob = new Blob([response.data], { type: 'text/html;charset=utf-8' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `bookmarks_export_${new Date().getTime()}.html`
          link.click()
          window.URL.revokeObjectURL(url)
          ElMessage.success('导出成功')
        } else {
          ElMessage.error('导出失败')
        }
      } catch (error) {
        ElMessage.error('导出失败')
      }
    },
    beforeUpload(file) {
      const isHTML = file.type === 'text/html' || file.name.endsWith('.html')
      if (!isHTML) {
        ElMessage.error('只能上传HTML格式的书签文件')
        return false
      }
      const isLt10M = file.size / 1024 / 1024 < 10
      if (!isLt10M) {
        ElMessage.error('文件大小不能超过10MB')
        return false
      }
      return true
    },
    async handleUpload(param) {
      const loading = ElLoading.service({
        lock: true,
        text: '正在导入书签...',
        background: 'rgba(0, 0, 0, 0.7)'
      })
      try {
        await importBookmarks(param.file)
        ElMessage.success('导入成功，开始AI分析...')
        this.fetchBookmarks()
        this.fetchFolders()
        this.startAiProgressPolling()
      } catch (error) {
        ElMessage.error('导入失败: ' + (error.message || '未知错误'))
      } finally {
        loading.close()
      }
    },
    startAiProgressPolling() {
      if (this.aiProgressTimer) clearInterval(this.aiProgressTimer)
      this.aiProgressTimer = setInterval(async () => {
        try {
          const response = await getAiProgress()
          if (response && response.data) {
            this.aiProgress = response.data
            if (!response.data.running) {
              clearInterval(this.aiProgressTimer)
              this.aiProgressTimer = null
              if (response.data.status === 'completed') {
                ElMessage.success('AI分析完成')
                this.fetchBookmarks()
              }
            }
          }
        } catch (error) {
          console.error('获取AI分析进度失败', error)
        }
      }, 1000)
    },
    startCheckProgressPolling() {
      if (this.checkProgressTimer) clearInterval(this.checkProgressTimer)
      this.checkProgressTimer = setInterval(async () => {
        try {
          const response = await getCheckProgress()
          if (response && response.data) {
            this.checkProgress = response.data
            if (!response.data.running) {
              clearInterval(this.checkProgressTimer)
              this.checkProgressTimer = null
              this.checkLoading = false
              if (response.data.status === 'completed') {
                ElMessage.success('批量检测完成')
                this.fetchBookmarks()
              }
            }
          }
        } catch (error) {
          console.error('获取检测进度失败', error)
        }
      }, 1000)
    },
    stopCheckProgressPolling() {
      if (this.checkProgressTimer) {
        clearInterval(this.checkProgressTimer)
        this.checkProgressTimer = null
      }
    }
  }
}
</script>

<style scoped>
.bookmark-container {
  padding: 16px;
}

.search-card {
  margin-bottom: 16px;
}

.search-row {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.search-form {
  margin-bottom: 0;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.search-buttons {
  margin-bottom: 0;
}

.operation-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.operation-left {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}

.operation-right {
  display: flex;
  align-items: center;
}

.upload-wrapper {
  display: inline-block;
}

.batch-operation-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  margin-top: 12px;
  background: #ecf5ff;
  border-radius: 4px;
}

.batch-info {
  font-size: 14px;
  color: #409eff;
}

.batch-buttons {
  display: flex;
  gap: 8px;
}

.content-card {
  margin-bottom: 16px;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
  padding: 8px;
}

.bookmark-card {
  position: relative;
  display: flex;
  gap: 12px;
  padding: 16px;
  background: #fff;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.bookmark-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.bookmark-card.card-selected {
  border-color: #409eff;
  background: #ecf5ff;
}

.card-checkbox {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 1;
}

.card-favicon {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  margin-top: 24px;
}

.card-favicon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 8px;
}

.card-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-ai-desc {
  font-size: 13px;
  color: #909399;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 12px;
  color: #909399;
}

.card-url,
.card-folder {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.tag-item {
  margin-right: 0;
}

.card-status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.check-time {
  font-size: 12px;
  color: #909399;
}

.card-actions {
  display: flex;
  flex-direction: column;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.3s;
}

.bookmark-card:hover .card-actions {
  opacity: 1;
}

.pagination {
  margin-top: 16px;
  text-align: right;
}

.favicon-img {
  width: 32px;
  height: 32px;
  object-fit: contain;
  border-radius: 4px;
}

.title-ai-container {
  display: flex;
  flex-direction: column;
  gap: 4px;
  line-height: 1.4;
}

.title-text {
  font-weight: 500;
  color: #303133;
}

.title-link {
  color: #409eff;
  text-decoration: none;
}

.title-link:hover {
  text-decoration: underline;
}

.ai-text {
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tag-container {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}

.time-text {
  font-size: 12px;
  color: #909399;
}

.action-buttons {
  display: flex;
  gap: 4px;
  justify-content: center;
  align-items: center;
}

:deep(.el-table__row) {
  height: 56px;
}

:deep(.el-table__cell) {
  padding: 8px 0;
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

.progress-bar {
  margin-top: 12px;
}

.progress-text {
  font-size: 12px;
  color: #606266;
}

:deep(.dialog-form .el-form-item) {
  margin-bottom: 22px;
}

.version-history {
  max-height: 500px;
  overflow-y: auto;
}

.version-header {
  padding-bottom: 12px;
  margin-bottom: 16px;
  border-bottom: 1px solid #ebeef5;
}

.version-bookmark-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.version-card {
  margin-bottom: 12px;
}

.version-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.version-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.version-number {
  font-size: 14px;
  font-weight: 600;
  color: #409eff;
}

.version-time {
  font-size: 12px;
  color: #909399;
}

.version-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.version-line {
  font-size: 13px;
}

.version-label {
  color: #909399;
}

.version-value {
  color: #303133;
}

.url-value {
  word-break: break-all;
}

.version-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid #ebeef5;
}
</style>
