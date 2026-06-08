<template>
  <div class="rss-source-container">
    <el-row :gutter="16">
      <!-- 左侧文件夹树 -->
      <el-col :span="6">
        <el-card class="folder-card" shadow="hover">
          <template #header>
            <div class="folder-card-header">
              <span>文件夹</span>
            </div>
          </template>
          <div class="folder-panel">
            <FolderTreeSelector
              v-model="selectedFolderId"
              @select="handleFolderSelect"
              @change="handleFolderChange"
              ref="folderTree"
            />
          </div>
        </el-card>
      </el-col>

      <!-- 右侧订阅源列表 -->
      <el-col :span="18">
        <!-- 搜索和操作栏 -->
        <el-card class="search-card" shadow="hover">
          <div class="search-row">
            <el-form :inline="true" :model="searchForm" class="search-form" size="small">
              <el-form-item label="关键词">
                <el-input v-model="searchForm.keyword" placeholder="搜索名称或URL" clearable style="width: 200px" />
              </el-form-item>
              <el-form-item label="健康状态">
                <el-select v-model="searchForm.healthStatus" placeholder="选择状态" clearable style="width: 120px">
                  <el-option label="正常" value="NORMAL" />
                  <el-option label="超时" value="TIMEOUT" />
                  <el-option label="无效" value="INVALID" />
                </el-select>
              </el-form-item>
              <el-form-item class="search-buttons">
                <el-button type="primary" @click="handleSearch">搜索</el-button>
                <el-button @click="handleReset">重置</el-button>
              </el-form-item>
            </el-form>
          </div>
          <div class="operation-row">
            <el-button type="success" size="small" @click="handleAdd">添加订阅源</el-button>
            <el-upload
              :http-request="handleUpload"
              :before-upload="beforeUpload"
              :show-file-list="false"
              name="file"
              accept=".opml,.xml"
              class="upload-wrapper"
            >
              <el-button type="primary" size="small">导入OPML</el-button>
            </el-upload>
            <el-button type="warning" size="small" @click="handleExport">导出OPML</el-button>
            <el-button type="info" size="small" @click="handleBatchCheck">批量检测</el-button>
          </div>
        </el-card>

        <!-- 订阅源列表 -->
        <el-card class="table-card" shadow="hover">
          <el-table
            v-loading="loading"
            :data="sourceList"
            border
            stripe
            style="width: 100%"
            size="small"
            :row-style="{height: '48px'}"
            :cell-style="{padding: '6px 0'}"
          >
            <el-table-column type="selection" width="45" align="center" />
            <el-table-column prop="name" label="名称" min-width="150" />
            <el-table-column prop="feedUrl" label="URL" min-width="200" show-overflow-tooltip>
              <template #default="scope">
                <a :href="scope.row.feedUrl" target="_blank" class="url-link">{{ scope.row.feedUrl }}</a>
              </template>
            </el-table-column>
            <el-table-column prop="folderName" label="文件夹" width="120" />
            <el-table-column label="抓取间隔" width="100" align="center">
              <template #default="scope">
                <span>{{ scope.row.fetchInterval }}分钟</span>
              </template>
            </el-table-column>
            <el-table-column label="健康状态" width="90" align="center">
              <template #default="scope">
                <el-tag :type="healthTagType(scope.row.healthStatus)" size="small">
                  {{ healthLabel(scope.row.healthStatus) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="最后抓取" width="150" align="center">
              <template #default="scope">
                <span class="time-text">{{ scope.row.lastFetchTime || '-' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="启用" width="70" align="center">
              <template #default="scope">
                <el-switch
                  v-model="scope.row.enabled"
                  @change="handleToggleEnabled(scope.row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200" align="center" fixed="right">
              <template #default="scope">
                <div class="action-buttons">
                  <el-button size="small" type="primary" @click="handleEdit(scope.row)">编辑</el-button>
                  <el-button size="small" type="warning" :loading="scope.row._refreshing" @click="handleRefresh(scope.row)">抓取</el-button>
                  <el-button size="small" type="danger" @click="handleDelete(scope.row)">删除</el-button>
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
      </el-col>
    </el-row>

    <!-- 编辑/新增对话框 -->
    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="600px">
      <el-form :model="editForm" label-width="100px" :rules="editRules" ref="editFormRef" class="dialog-form">
        <el-form-item label="订阅URL" prop="feedUrl">
          <el-input v-model="editForm.feedUrl" placeholder="请输入RSS订阅URL" />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="editForm.name" placeholder="请输入订阅源名称（可选）" />
        </el-form-item>
        <el-form-item label="文件夹" prop="folderId">
          <el-select v-model="editForm.folderId" placeholder="选择文件夹" clearable filterable style="width: 100%">
            <el-option
              v-for="folder in folderOptions"
              :key="folder.id"
              :label="folder.name"
              :value="folder.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="抓取间隔" prop="fetchInterval">
          <el-select v-model="editForm.fetchInterval" placeholder="选择抓取间隔" style="width: 100%">
            <el-option :value="30" label="30分钟" />
            <el-option :value="60" label="60分钟" />
            <el-option :value="120" label="120分钟" />
            <el-option :value="240" label="240分钟" />
            <el-option :value="480" label="480分钟" />
          </el-select>
        </el-form-item>
        <el-form-item label="启用" prop="enabled">
          <el-switch v-model="editForm.enabled" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="saveLoading" @click="handleSave">保存</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import {
  getRssSourceList,
  addRssSource,
  updateRssSource,
  deleteRssSource,
  refreshRssSource,
  importOpml,
  exportOpml,
  getRssFolderList
} from '@/api/rss'
import FolderTreeSelector from './components/FolderTreeSelector.vue'

export default {
  name: 'RssSourceList',
  components: { FolderTreeSelector },
  data() {
    return {
      loading: false,
      sourceList: [],
      total: 0,
      currentPage: 1,
      pageSize: 10,
      selectedFolderId: null,
      folderOptions: [],
      searchForm: {
        keyword: '',
        healthStatus: ''
      },
      dialogVisible: false,
      dialogTitle: '添加订阅源',
      isEdit: false,
      editRules: {
        feedUrl: [{ required: true, message: '请输入订阅URL', trigger: 'blur' }]
      },
      editForm: {
        id: null,
        feedUrl: '',
        name: '',
        folderId: null,
        fetchInterval: 60,
        enabled: true
      },
      saveLoading: false
    }
  },
  created() {
    this.fetchSources()
    this.fetchFolderOptions()
  },
  methods: {
    async fetchSources() {
      this.loading = true
      try {
        const response = await getRssSourceList({
          body: {
            keyword: this.searchForm.keyword,
            healthStatus: this.searchForm.healthStatus,
            folderId: this.selectedFolderId
          },
          page: this.currentPage,
          size: this.pageSize
        })
        if (response && response.data) {
          this.sourceList = (response.data.result || []).map(item => ({
            ...item,
            _refreshing: false
          }))
          this.total = response.data.totalSize || 0
        }
      } catch (error) {
        ElMessage.error('获取订阅源列表失败')
      } finally {
        this.loading = false
      }
    },
    async fetchFolderOptions() {
      try {
        const response = await getRssFolderList()
        if (response && response.code === 200) {
          this.folderOptions = response.data || []
        }
      } catch (error) {
        console.error('获取文件夹列表失败', error)
      }
    },
    handleFolderSelect(folder) {
      this.selectedFolderId = folder.id
      this.currentPage = 1
      this.fetchSources()
    },
    handleFolderChange() {
      this.fetchSources()
      this.fetchFolderOptions()
    },
    handleSearch() {
      this.currentPage = 1
      this.fetchSources()
    },
    handleReset() {
      this.searchForm = {
        keyword: '',
        healthStatus: ''
      }
      this.currentPage = 1
      this.fetchSources()
    },
    handleSizeChange(size) {
      this.pageSize = size
      this.currentPage = 1
      this.fetchSources()
    },
    handleCurrentChange(page) {
      this.currentPage = page
      this.fetchSources()
    },
    handleAdd() {
      this.isEdit = false
      this.dialogTitle = '添加订阅源'
      this.editForm = {
        id: null,
        feedUrl: '',
        name: '',
        folderId: null,
        fetchInterval: 60,
        enabled: true
      }
      this.dialogVisible = true
    },
    handleEdit(row) {
      this.isEdit = true
      this.dialogTitle = '编辑订阅源'
      this.editForm = {
        id: row.id,
        feedUrl: row.feedUrl,
        name: row.name || '',
        folderId: row.folderId || null,
        fetchInterval: row.fetchInterval || 60,
        enabled: row.enabled !== false
      }
      this.dialogVisible = true
    },
    async handleSave() {
      this.$refs.editFormRef.validate(async (valid) => {
        if (!valid) return
        this.saveLoading = true
        try {
          let response
          if (this.isEdit) {
            response = await updateRssSource(this.editForm)
          } else {
            response = await addRssSource(this.editForm)
          }
          if (response && response.code === 200) {
            ElMessage.success(this.isEdit ? '保存成功' : '添加成功')
            this.dialogVisible = false
            this.fetchSources()
          } else {
            ElMessage.error(response.msg || (this.isEdit ? '保存失败' : '添加失败'))
          }
        } catch (error) {
          ElMessage.error(this.isEdit ? '保存失败' : '添加失败')
        } finally {
          this.saveLoading = false
        }
      })
    },
    async handleDelete(row) {
      try {
        await ElMessageBox.confirm('确定要删除该订阅源吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        const response = await deleteRssSource(row.id)
        if (response && response.code === 200) {
          ElMessage.success('删除成功')
          this.fetchSources()
        }
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('删除失败')
        }
      }
    },
    async handleRefresh(row) {
      row._refreshing = true
      try {
        const response = await refreshRssSource(row.id)
        if (response && response.code === 200) {
          const data = response.data || {}
          const msg = `抓取完成：新增 ${data.newArticleCount || 0} 篇文章，HTTP状态 ${data.httpStatus || '-'}`
          ElMessage.success(msg)
          this.fetchSources()
        } else {
          ElMessage.error(response.msg || '抓取失败')
        }
      } catch (error) {
        ElMessage.error('抓取失败')
      } finally {
        row._refreshing = false
      }
    },
    async handleToggleEnabled(row) {
      try {
        const response = await updateRssSource({
          id: row.id,
          enabled: row.enabled
        })
        if (response && response.code === 200) {
          ElMessage.success(row.enabled ? '已启用' : '已禁用')
        } else {
          row.enabled = !row.enabled
          ElMessage.error(response.msg || '操作失败')
        }
      } catch (error) {
        row.enabled = !row.enabled
        ElMessage.error('操作失败')
      }
    },
    async handleExport() {
      try {
        const response = await exportOpml()
        const blob = new Blob([response.data], { type: 'application/xml;charset=utf-8' })
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `rss_export_${new Date().getTime()}.opml`
        link.click()
        window.URL.revokeObjectURL(url)
        ElMessage.success('导出成功')
      } catch (error) {
        ElMessage.error('导出失败')
      }
    },
    beforeUpload(file) {
      const isOpml = file.name.endsWith('.opml') || file.name.endsWith('.xml')
      if (!isOpml) {
        ElMessage.error('只能上传OPML或XML格式的文件')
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
        text: '正在导入OPML...',
        background: 'rgba(0, 0, 0, 0.7)'
      })
      try {
        const response = await importOpml(param.file)
        if (response && response.code === 200) {
          const data = response.data || {}
          const msg = `导入完成：共 ${data.totalCount || 0} 个，新增 ${data.createdCount || 0} 个，跳过重复 ${data.duplicateCount || 0} 个`
          ElMessage.success(msg)
          this.fetchSources()
          if (this.$refs.folderTree) {
            this.$refs.folderTree.loadTree()
          }
        } else {
          ElMessage.error(response.msg || '导入失败')
        }
      } catch (error) {
        ElMessage.error('导入失败: ' + (error.message || '未知错误'))
      } finally {
        loading.close()
      }
    },
    async handleBatchCheck() {
      try {
        await ElMessageBox.confirm('确定要批量检测所有订阅源的健康状态吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        const promises = this.sourceList.map(row => {
          row._refreshing = true
          return refreshRssSource(row.id).finally(() => {
            row._refreshing = false
          })
        })
        await Promise.allSettled(promises)
        ElMessage.success('批量检测完成')
        this.fetchSources()
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('批量检测失败')
        }
      }
    },
    healthTagType(status) {
      const map = {
        NORMAL: 'success',
        TIMEOUT: 'warning',
        INVALID: 'danger'
      }
      return map[status] || 'info'
    },
    healthLabel(status) {
      const map = {
        NORMAL: '正常',
        TIMEOUT: '超时',
        INVALID: '无效'
      }
      return map[status] || status || '-'
    }
  }
}
</script>

<style scoped>
.rss-source-container {
  padding: 16px;
}

.folder-card {
  margin-bottom: 16px;
}

.folder-card-header {
  font-weight: 500;
  font-size: 14px;
}

.folder-panel {
  height: calc(100vh - 160px);
  overflow-y: auto;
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
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}

.upload-wrapper {
  display: inline-block;
}

.table-card {
  margin-bottom: 16px;
}

.pagination {
  margin-top: 16px;
  text-align: right;
}

.url-link {
  color: #409eff;
  text-decoration: none;
}

.url-link:hover {
  text-decoration: underline;
}

.time-text {
  font-size: 12px;
  color: #909399;
}

.action-buttons {
  display: flex;
  gap: 0px;
  justify-content: center;
  align-items: center;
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

:deep(.dialog-form .el-form-item) {
  margin-bottom: 22px;
}
</style>
