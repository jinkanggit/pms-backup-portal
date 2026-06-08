<template>
  <el-card class="box-card">
    <template #header>
      <div class="clearfix">
        <span>数据库维护</span>
        <div style="float:right;display:flex;gap:8px;">
          <el-upload :show-file-list="false" :before-upload="beforeSqlUpload" :http-request="handleUploadRestore" accept=".sql">
            <el-button type="warning" size="small" :loading="uploadRestoreLoading">上传恢复</el-button>
          </el-upload>
          <el-button type="primary" size="small" @click="backup()">备份数据库</el-button>
        </div>
      </div>
    </template>

    <el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 98%; margin-top:16px;" :cell-style="cellStyle">
      <el-table-column align="center" label="备份文件名称" min-width="100" :show-overflow-tooltip="true">
        <template #default="scope">
          <span>{{ scope.row.sqlFileName }}</span>
        </template>
      </el-table-column>
      <el-table-column align="center" label="保存地址" min-width="125" :show-overflow-tooltip="true">
        <template #default="scope">
          <span>{{ scope.row.saveAddr }}</span>
        </template>
      </el-table-column>
      <el-table-column align="center" label="创建时间" width="180">
        <template #default="scope">
          <span>{{ scope.row.createTime }}</span>
        </template>
      </el-table-column>
      <el-table-column align="center" label="备份日志" min-width="250">
        <template #default="scope">
          <div class="log-cell">
            <span :class="getLogStatus(scope.row)" class="status-badge">
              {{ getLogStatusText(scope.row) }}
            </span>
            <el-button type="primary" link size="small" @click="showLog(scope.row)" class="log-btn">
              查看详情
            </el-button>
          </div>
        </template>
      </el-table-column>
      <el-table-column align="center" label="操作" width="240">
        <template #default="scope">
          <el-button type="primary" size="small" @click="downloadBackup(scope.row)">下载</el-button>
          <el-button type="warning" size="small" @click="restoreBackupFile(scope.row.sqlFileName)">恢复</el-button>
          <el-button type="danger" size="small" @click="deleteBackupFileById(scope.row.sqlFileName)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <el-pagination class="pagination-container" background @size-change="handleSizeChange"
      @current-change="handleCurrentChange" v-model:current-page="listQuery.page" v-model:page-size="listQuery.size"
      :total="count" :page-sizes="[10, 20, 30]" layout="total, sizes, prev, pager, next, jumper" />

    <!-- 日志弹窗 -->
    <el-dialog :title="currentBackup ? '备份日志 - ' + currentBackup.sqlFileName : '备份日志'" v-model="logDialogVisible" width="60%">
      <div class="log-content">
        <pre>{{ currentLog }}</pre>
      </div>
    </el-dialog>
  </el-card>
</template>

<script>
import { ElMessage, ElMessageBox } from 'element-plus'
import { databaseBackup, databaseBackupList, downloadBackup, getBackupLog, deleteBackup, restoreBackup, uploadAndRestore } from '@/api/database'

export default {
  name: 'DatabaseContorl',
  created() {
    this.getList()
  },
  data() {
    return {
      list: null,
      listLoading: true,
      count: 0,
      listQuery: {
        page: 1,
        size: 10
      },
      logDialogVisible: false,
      currentBackup: null,
      currentLog: '',
      logCache: {},
      uploadRestoreLoading: false
    }
  },
  computed: {
    cellStyle() {
      return {
        padding: '12px 0',
        height: '50px'
      }
    }
  },
  methods: {
    getList() {
      this.listLoading = true
      var body = this.listQuery
      databaseBackupList({ body }).then(response => {
        var rtn = (response && response.data) ? response.data.result : null
        if (rtn) {
          this.list = rtn
        } else {
          this.list = []
        }
        this.count = (response && response.data) ? (response.data.totalSize || 0) : 0
        this.listLoading = false
      }).catch(() => {
        this.list = []
        this.count = 0
        this.listLoading = false
      })
    },
    backup() {
      databaseBackup().then(response => {
        var rtn = (response && response.data) ? response.data : null
        if (rtn) {
          ElMessage.success('数据库备份成功!')
          this.getList()
        } else {
          ElMessage.error('数据库备份失败!')
        }
      }).catch(() => {
        ElMessage.error('数据库备份失败!')
      })
    },
    downloadBackup(row) {
      if (!row.saveAddr) {
        ElMessage.error('备份文件路径不存在')
        return
      }
      downloadBackup(row.sqlFileName).then(response => {
        if (response && response.data) {
          const blob = new Blob([response.data], { type: 'text/sql;charset=utf-8' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = row.sqlFileName
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          window.URL.revokeObjectURL(url)
          ElMessage.success('备份文件下载成功!')
        } else {
          ElMessage.error('下载失败!')
        }
      }).catch(() => {
        ElMessage.error('下载失败!')
      })
    },
    showLog(row) {
      this.currentBackup = row
      if (this.logCache[row.sqlFileName]) {
        this.currentLog = this.logCache[row.sqlFileName]
        this.logDialogVisible = true
        return
      }
      getBackupLog(row.sqlFileName).then(response => {
        if (response && response.data) {
          this.currentLog = response.data
          this.logCache[row.sqlFileName] = response.data
        } else {
          this.currentLog = '暂无日志信息'
        }
        this.logDialogVisible = true
      }).catch(() => {
        this.currentLog = '获取日志失败'
        this.logDialogVisible = true
      })
    },
    getLogStatus(row) {
      if (!this.logCache[row.sqlFileName]) {
        return 'status-pending'
      }
      const log = this.logCache[row.sqlFileName]
      if (log.includes('数据库备份成功')) {
        return 'status-success'
      } else if (log.includes('失败') || log.includes('异常')) {
        return 'status-error'
      }
      return 'status-pending'
    },
    getLogStatusText(row) {
      if (!this.logCache[row.sqlFileName]) {
        return '未加载'
      }
      const log = this.logCache[row.sqlFileName]
      if (log.includes('数据库备份成功')) {
        return '备份成功'
      } else if (log.includes('失败') || log.includes('异常')) {
        return '备份失败'
      }
      return '未知'
    },
    deleteBackupFileById(sqlFileName) {
      ElMessageBox.confirm('此操作将永久删除该备份文件及记录, 是否继续?', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        deleteBackup(sqlFileName).then(() => {
          ElMessage.success('删除成功!')
          this.getList()
        }).catch(() => {
          ElMessage.error('删除失败!')
        })
      }).catch(() => {
        ElMessage.info('已取消删除')
      })
    },
    restoreBackupFile(sqlFileName) {
      ElMessageBox.confirm('恢复操作将覆盖当前数据库，恢复前会自动备份。是否继续？', '危险操作', {
        confirmButtonText: '确定恢复',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }).then(() => {
        this.listLoading = true
        restoreBackup(sqlFileName).then(response => {
          this.listLoading = false
          const rtn = (response && response.data) ? response.data : null
          if (rtn) {
            ElMessage.success('数据库恢复成功!')
            this.getList()
          } else {
            ElMessage.error('数据库恢复失败!')
          }
        }).catch(() => {
          this.listLoading = false
          ElMessage.error('数据库恢复失败!')
        })
      }).catch(() => {
        ElMessage.info('已取消恢复')
      })
    },
    beforeSqlUpload(file) {
      if (!file.name.endsWith('.sql')) {
        ElMessage.error('只能上传.sql文件')
        return false
      }
      return true
    },
    handleUploadRestore(param) {
      ElMessageBox.confirm('上传恢复将覆盖当前数据库，恢复前会自动备份。是否继续？', '危险操作', {
        confirmButtonText: '确定恢复',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.uploadRestoreLoading = true
        const formData = new FormData()
        formData.append('file', param.file)
        uploadAndRestore(formData).then(response => {
          this.uploadRestoreLoading = false
          const rtn = (response && response.data) ? response.data : null
          if (rtn) {
            ElMessage.success('数据库恢复成功!')
            this.getList()
          } else {
            ElMessage.error('数据库恢复失败!')
          }
        }).catch(() => {
          this.uploadRestoreLoading = false
          ElMessage.error('数据库恢复失败!')
        })
      }).catch(() => {
        ElMessage.info('已取消恢复')
      })
    },
    handleSizeChange(size) {
      this.listQuery.size = size
      this.getList()
    },
    handleCurrentChange(page) {
      this.listQuery.page = page
      this.getList()
    }
  }
}
</script>

<style rel="stylesheet/scss" lang="scss" scoped>
.pagination-container {
  float: right;
  margin-top: 0.75rem;
  margin-bottom: 0.75rem;
}

.text {
  font-size: 14px;
}

.item {
  margin-bottom: 18px;
}

.box-card {
  width: 98%;
  margin: 1%;
}

.clearfix:before,
.clearfix:after {
  display: table;
  content: '';
}

.clearfix:after {
  clear: both;
}

.clearfix span {
  font-weight: 600;
}

.log-content {
  max-height: 400px;
  overflow-y: auto;
  background-color: #f5f5f5;
  padding: 15px;
  border-radius: 4px;
}

.log-content pre {
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
  font-family: monospace;
  font-size: 13px;
  color: #333;
}

.log-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.status-badge {
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 500;
}

.status-success {
  background-color: #f0f9eb;
  color: #67c23a;
}

.status-error {
  background-color: #fef0f0;
  color: #f56c6c;
}

.status-pending {
  background-color: #fafafa;
  color: #909399;
}

.log-btn {
  color: #409eff;
  padding: 0;
}

.log-btn:hover {
  color: #66b1ff;
}

:deep(.el-card__header) {
  padding: 8px 15px;
  line-height: 1.4;
}

:deep(.el-card__body) {
  padding: 12px 15px;
}

:deep(.el-table td) {
  padding: 6px 0;
}

:deep(.el-table th) {
  padding: 8px 0;
}
</style>
