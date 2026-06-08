<template>
  <el-card shadow="never">
    <div class="album-header">
      <h2>相册管理</h2>
      <el-button type="primary" @click="openDialog()">新建相册</el-button>
    </div>
    <!-- Album cards grid -->
    <div class="album-grid" v-loading="loading">
      <div class="album-card" v-for="album in albumList" :key="album.id" @click="goDetail(album)">
        <div class="album-cover">
          <el-image :src="album.albumPhotoPath" fit="cover" style="width:100%;height:200px">
            <template #error><div class="image-placeholder"><el-icon><el-icon-picture /></el-icon></div></template>
          </el-image>
        </div>
        <div class="album-info">
          <h3>{{ album.albumName }}</h3>
          <p class="album-desc">{{ album.description || '暂无描述' }}</p>
          <div class="album-meta">
            <span>{{ album.photoCount || 0 }} 张照片</span>
            <div class="album-actions">
              <el-button link type="primary" size="small" @click.stop="openDialog(album)">编辑</el-button>
              <el-button link type="danger" size="small" @click.stop="handleDelete(album)">删除</el-button>
            </div>
          </div>
        </div>
      </div>
      <el-empty v-if="!loading && albumList.length === 0" description="暂无相册" />
    </div>
    <!-- Pagination -->
    <div class="album-pagination" v-if="total > 0">
      <el-pagination background layout="prev, pager, next" :total="total" :page-size="pageSize" v-model:current-page="currentPage" @current-change="loadAlbums" />
    </div>
    <!-- Create/Edit Dialog -->
    <el-dialog v-model="dialogVisible" :title="editAlbum ? '编辑相册' : '新建相册'" width="500px" destroy-on-close>
      <el-form :model="formData" label-width="80px">
        <el-form-item label="相册名称" required>
          <el-input v-model="formData.albumName" placeholder="请输入相册名称" />
        </el-form-item>
        <el-form-item label="相册描述">
          <el-input v-model="formData.description" type="textarea" :rows="3" placeholder="请输入相册描述" />
        </el-form-item>
        <el-form-item label="封面图片">
          <el-tabs v-model="coverTab" class="cover-tabs">
            <el-tab-pane label="上传图片" name="upload">
              <el-upload
                class="cover-uploader"
                action=""
                :auto-upload="false"
                :show-file-list="false"
                accept="image/*"
                :on-change="handleCoverChange"
              >
                <el-image v-if="formData.albumPhotoPath" :src="formData.albumPhotoPath" fit="cover" style="width:200px;height:120px" />
                <el-icon v-else class="cover-uploader-icon"><el-icon-plus /></el-icon>
              </el-upload>
            </el-tab-pane>
            <el-tab-pane label="输入URL" name="url">
              <el-input v-model="formData.albumPhotoPath" placeholder="请输入封面图片地址" />
            </el-tab-pane>
          </el-tabs>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script>
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAlbumPage, saveOrUpdate, deleteAlbum } from '@/api/album'
import { upload as uploadPhoto } from '@/api/photo'

export default {
  name: 'AlbumList',
  data() {
    return {
      loading: false,
      saving: false,
      albumList: [],
      total: 0,
      currentPage: 1,
      pageSize: 12,
      dialogVisible: false,
      editAlbum: null,
      coverTab: 'upload',
      formData: {
        albumName: '',
        description: '',
        albumPhotoPath: ''
      }
    }
  },
  created() {
    this.loadAlbums()
  },
  methods: {
    async loadAlbums() {
      this.loading = true
      try {
        const response = await getAlbumPage({
          body: {
            page: this.currentPage,
            size: this.pageSize
          }
        })
        if (response && response.data) {
          this.albumList = response.data.result || response.data.list || []
          this.total = response.data.totalSize || response.data.total || 0
        }
      } catch (error) {
        ElMessage.error('获取相册列表失败')
      } finally {
        this.loading = false
      }
    },
    async handleCoverChange(file) {
      if (!file || !file.raw) return
      const formData = new FormData()
      formData.append('file', file.raw)
      formData.append('albumId', 0) // 封面图临时用0
      try {
        const res = await uploadPhoto(formData)
        if (res && res.data && res.data.originalPhotoPath) {
          this.formData.albumPhotoPath = res.data.originalPhotoPath
          ElMessage.success('封面上传成功')
        } else {
          ElMessage.error('封面上传失败')
        }
      } catch (error) {
        ElMessage.error('封面上传失败')
      }
    },
    openDialog(album) {
      if (album) {
        this.editAlbum = album
        this.coverTab = album.albumPhotoPath ? 'upload' : 'upload'
        this.formData = {
          id: album.id,
          albumName: album.albumName,
          description: album.description || '',
          albumPhotoPath: album.albumPhotoPath || ''
        }
      } else {
        this.editAlbum = null
        this.coverTab = 'upload'
        this.formData = {
          albumName: '',
          description: '',
          albumPhotoPath: ''
        }
      }
      this.dialogVisible = true
    },
    async handleSave() {
      if (!this.formData.albumName) {
        ElMessage.warning('请输入相册名称')
        return
      }
      this.saving = true
      try {
        await saveOrUpdate(this.formData)
        ElMessage.success(this.editAlbum ? '编辑成功' : '创建成功')
        this.dialogVisible = false
        this.loadAlbums()
      } catch (error) {
        ElMessage.error(this.editAlbum ? '编辑失败' : '创建失败')
      } finally {
        this.saving = false
      }
    },
    async handleDelete(album) {
      try {
        await ElMessageBox.confirm('确定要删除该相册吗？删除后不可恢复！', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        await deleteAlbum({ id: album.id })
        ElMessage.success('删除成功')
        this.loadAlbums()
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('删除失败')
        }
      }
    },
    goDetail(album) {
      this.$router.push({ name: 'albumDetail', params: { albumId: album.id } })
    }
  }
}
</script>

<style lang="scss" scoped>
.album-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;

  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
  }
}

.album-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 20px;
  min-height: 200px;
}

.album-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: box-shadow 0.3s, transform 0.2s;

  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    transform: translateY(-2px);
  }
}

.album-cover {
  width: 100%;
  height: 200px;
  overflow: hidden;
  background-color: #f5f7fa;
}

.image-placeholder {
  width: 100%;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  color: #c0c4cc;
  font-size: 40px;
}

.album-info {
  padding: 12px;

  h3 {
    margin: 0 0 6px;
    font-size: 15px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.album-desc {
  margin: 0 0 8px;
  font-size: 13px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.album-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #909399;
}

.album-actions {
  display: flex;
  gap: 4px;
}

.album-pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.cover-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: 10px;
  }
}

.cover-uploader {
  :deep(.el-upload) {
    border: 1px dashed var(--el-border-color);
    border-radius: 6px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    width: 200px;
    height: 120px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: border-color 0.3s;

    &:hover {
      border-color: var(--el-color-primary);
    }
  }
}

.cover-uploader-icon {
  font-size: 28px;
  color: #8c939d;
}
</style>
