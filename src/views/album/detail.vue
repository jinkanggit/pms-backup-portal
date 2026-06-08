<template>
  <el-card shadow="never">
    <div class="detail-header">
      <el-button @click="goBack"><el-icon><el-icon-arrow-left /></el-icon>返回相册</el-button>
      <h2>{{ albumName }}</h2>
      <el-button type="primary" @click="triggerUpload">上传照片</el-button>
      <input type="file" ref="fileInput" accept="image/*" multiple style="display:none" @change="handleUpload" />
    </div>
    <!-- Photo grid -->
    <div class="photo-grid" v-loading="loading">
      <div class="photo-card" v-for="photo in photoList" :key="photo.id">
        <el-image :src="photo.thumbnailPath || photo.originalPhotoPath" fit="cover" style="width:100%;height:180px" :preview-src-list="[photo.originalPhotoPath]" :initial-index="0">
          <template #error><div class="image-placeholder"><el-icon><el-icon-picture /></el-icon></div></template>
        </el-image>
        <div class="photo-info">
          <span class="photo-name">{{ photo.photoName }}</span>
          <div class="photo-actions">
            <el-button link type="primary" size="small" @click="editDescription(photo)">编辑</el-button>
            <el-button link type="primary" size="small" @click="setCover(photo)">设为封面</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(photo)">删除</el-button>
          </div>
        </div>
        <div class="photo-desc" v-if="photo.description">{{ photo.description }}</div>
      </div>
      <el-empty v-if="!loading && photoList.length === 0" description="暂无照片" />
    </div>
    <!-- Pagination -->
    <div class="photo-pagination" v-if="total > 0">
      <el-pagination background layout="prev, pager, next" :total="total" :page-size="pageSize" v-model:current-page="currentPage" @current-change="loadPhotos" />
    </div>
  </el-card>
</template>

<script>
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { getPhotoPage, upload, deletePhoto, saveOrUpdate } from '@/api/photo'
import { setCoverImgAddr } from '@/api/album'

export default {
  name: 'AlbumDetail',
  data() {
    return {
      loading: false,
      photoList: [],
      total: 0,
      currentPage: 1,
      pageSize: 12,
      albumName: ''
    }
  },
  computed: {
    albumId() {
      return this.$route.params.albumId
    }
  },
  created() {
    this.albumName = this.$route.query.albumName || '相册详情'
    this.loadPhotos()
  },
  methods: {
    async loadPhotos() {
      this.loading = true
      try {
        const response = await getPhotoPage({
          albumId: this.albumId,
          page: this.currentPage,
          size: this.pageSize
        })
        if (response && response.data) {
          this.photoList = response.data.result || response.data.list || []
          this.total = response.data.totalSize || response.data.total || 0
        }
      } catch (error) {
        ElMessage.error('获取照片列表失败')
      } finally {
        this.loading = false
      }
    },
    goBack() {
      this.$router.push({ name: 'albumList' })
    },
    triggerUpload() {
      this.$refs.fileInput.click()
    },
    async handleUpload(event) {
      const files = event.target.files
      if (!files || files.length === 0) return

      const loadingInstance = ElLoading.service({
        lock: true,
        text: '正在上传照片...',
        background: 'rgba(0, 0, 0, 0.7)'
      })

      try {
        let successCount = 0
        let failCount = 0
        // 并行上传，最多3个并发
        const concurrency = 3
        const fileArray = Array.from(files)
        for (let i = 0; i < fileArray.length; i += concurrency) {
          const chunk = fileArray.slice(i, i + concurrency)
          const results = await Promise.allSettled(
            chunk.map(file => {
              const formData = new FormData()
              formData.append('file', file)
              formData.append('albumId', this.albumId)
              return upload(formData)
            })
          )
          results.forEach(r => {
            if (r.status === 'fulfilled') successCount++
            else failCount++
          })
        }
        if (successCount > 0) {
          ElMessage.success(`成功上传 ${successCount} 张照片${failCount > 0 ? `，${failCount} 张失败` : ''}`)
          this.loadPhotos()
        } else {
          ElMessage.error('上传失败')
        }
      } finally {
        loadingInstance.close()
        event.target.value = ''
      }
    },
    async editDescription(photo) {
      try {
        const { value } = await ElMessageBox.prompt('请输入照片描述', '编辑描述', {
          inputValue: photo.description || '',
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          inputType: 'textarea'
        })
        await saveOrUpdate({
          id: photo.id,
          description: value
        })
        photo.description = value
        ElMessage.success('描述已更新')
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('更新描述失败')
        }
      }
    },
    async setCover(photo) {
      try {
        await setCoverImgAddr({
          id: this.albumId,
          albumPhotoPath: photo.originalPhotoPath || photo.thumbnailPath
        })
        ElMessage.success('设置封面成功')
      } catch (error) {
        ElMessage.error('设置封面失败')
      }
    },
    async handleDelete(photo) {
      try {
        await ElMessageBox.confirm('确定要删除该照片吗？删除后不可恢复！', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        await deletePhoto({ id: photo.id })
        ElMessage.success('删除成功')
        this.loadPhotos()
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('删除失败')
        }
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.detail-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;

  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    flex: 1;
  }
}

.photo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
  min-height: 200px;
}

.photo-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  overflow: hidden;
  transition: box-shadow 0.3s;

  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }
}

.image-placeholder {
  width: 100%;
  height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  color: #c0c4cc;
  font-size: 36px;
}

.photo-info {
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.photo-name {
  font-size: 13px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  margin-right: 8px;
}

.photo-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.photo-desc {
  padding: 0 12px 10px;
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.photo-pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
</style>
