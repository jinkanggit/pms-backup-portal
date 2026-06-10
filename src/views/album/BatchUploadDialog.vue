<template>
  <el-dialog v-model="visible" title="批量上传照片" width="900px" destroy-on-close :close-on-click-modal="false" @close="handleClose">
    <!-- Step 1: 选择图片 -->
    <div v-if="step === 'select'" class="upload-step">
      <div class="upload-toolbar">
        <div class="upload-settings">
          <el-checkbox v-model="uploadOriginal" label="原图上传" />
          <template v-if="!uploadOriginal">
            <span class="setting-label">压缩质量：</span>
            <el-slider v-model="compressQuality" :min="10" :max="100" :step="5" style="width:150px" :format-tooltip="v => v + '%'" />
            <span class="setting-label" style="margin-left:20px">输出格式：</span>
            <el-select v-model="outputFormat" size="small" style="width:100px">
              <el-option label="JPEG" value="image/jpeg" />
              <el-option label="PNG" value="image/png" />
              <el-option label="WebP" value="image/webp" />
            </el-select>
            <span class="setting-label" style="margin-left:20px">最大宽度：</span>
            <el-input-number v-model="maxWidth" size="small" :min="0" :step="100" style="width:120px" placeholder="0=不限" />
            <span class="setting-hint">px (0=不限)</span>
          </template>
        </div>
      </div>
      <div class="upload-dropzone" @dragover.prevent @drop.prevent="handleDrop" @click="triggerFileInput">
        <el-icon class="dropzone-icon"><el-icon-upload-filled /></el-icon>
        <p>点击或拖拽图片到此处</p>
        <p class="dropzone-hint">支持 JPG、PNG、WebP、GIF 格式</p>
      </div>
      <input type="file" ref="fileInput" accept="image/*" multiple style="display:none" @change="handleFileSelect" />
      <!-- 已选图片列表 -->
      <div v-if="fileList.length > 0" class="file-list">
        <div class="file-list-header">
          <span>已选择 {{ fileList.length }} 张图片</span>
          <el-button type="danger" size="small" link @click="fileList = []">清空</el-button>
        </div>
        <div class="file-list-grid">
          <div class="file-item" v-for="(item, index) in fileList" :key="index">
            <div class="file-thumb" @click="openCropper(index)">
              <img :src="item.thumbUrl" />
              <div class="file-thumb-overlay">
                <el-icon><el-icon-scissors /></el-icon>
                <span>裁剪</span>
              </div>
            </div>
            <div class="file-item-info">
              <span class="file-name" :title="item.file.name">{{ item.file.name }}</span>
              <span class="file-size">{{ formatSize(item.file.size) }}</span>
            </div>
            <el-button type="danger" size="small" link @click="fileList.splice(index, 1)">
              <el-icon><el-icon-delete /></el-icon>
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Step 2: 裁剪 -->
    <div v-if="step === 'crop'" class="crop-step">
      <div class="crop-toolbar">
        <span class="setting-label">裁剪比例：</span>
        <el-radio-group v-model="cropAspectRatio" size="small" @change="applyAspectRatio">
          <el-radio-button :label="NaN">自由</el-radio-button>
          <el-radio-button :label="1">1:1</el-radio-button>
          <el-radio-button :label="4/3">4:3</el-radio-button>
          <el-radio-button :label="16/9">16:9</el-radio-button>
          <el-radio-button :label="3/2">3:2</el-radio-button>
          <el-radio-button :label="2/3">2:3</el-radio-button>
        </el-radio-group>
        <span class="setting-label" style="margin-left:20px">输出形状：</span>
        <el-radio-group v-model="cropShape" size="small">
          <el-radio-button label="rect">矩形</el-radio-button>
          <el-radio-button label="circle">圆形</el-radio-button>
        </el-radio-group>
      </div>
      <div class="crop-container">
        <div class="crop-main">
          <img :src="cropSrc" ref="cropImg" />
        </div>
        <div class="crop-preview-area">
          <h4>预览</h4>
          <div class="crop-preview-box" ref="cropPreview" :class="{ 'circle-preview': cropShape === 'circle' }"></div>
        </div>
      </div>
      <div class="crop-footer">
        <el-button @click="step = 'select'">返回</el-button>
        <el-button type="primary" @click="applyCrop">确认裁剪</el-button>
      </div>
    </div>

    <!-- Step 3: 上传进度 -->
    <div v-if="step === 'upload'" class="upload-progress-step">
      <div class="progress-summary">
        <el-progress :percentage="totalProgress" :status="uploadStatus" :stroke-width="20" :text-inside="true" />
        <p class="progress-text">{{ uploadedCount }} / {{ fileList.length }} 张已上传</p>
      </div>
      <div class="progress-list">
        <div class="progress-item" v-for="(item, index) in fileList" :key="index">
          <img :src="item.thumbUrl" class="progress-thumb" />
          <span class="progress-name">{{ item.file.name }}</span>
          <el-icon v-if="item.uploadStatus === 'success'" class="progress-icon success"><el-icon-circle-check-filled /></el-icon>
          <el-icon v-else-if="item.uploadStatus === 'error'" class="progress-icon error"><el-icon-circle-close-filled /></el-icon>
          <el-icon v-else class="progress-icon pending"><el-icon-loading /></el-icon>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button v-if="step === 'select'" @click="visible = false">取消</el-button>
      <el-button v-if="step === 'select'" type="primary" :disabled="fileList.length === 0" @click="startUpload">
        开始上传 ({{ fileList.length }}张)
      </el-button>
    </template>
  </el-dialog>
</template>

<script>
import Cropper from 'cropperjs'
import 'cropperjs/dist/cropper.css'
import { upload } from '@/api/photo'

export default {
  name: 'BatchUploadDialog',
  props: {
    albumId: { type: [String, Number], required: true }
  },
  data() {
    return {
      visible: false,
      step: 'select',
      fileList: [],
      uploadOriginal: false,
      compressQuality: 80,
      outputFormat: 'image/jpeg',
      maxWidth: 0,
      cropAspectRatio: NaN,
      cropShape: 'rect',
      cropSrc: '',
      cropIndex: -1,
      cropper: null,
      uploadedCount: 0,
      uploadStatus: ''
    }
  },
  computed: {
    totalProgress() {
      if (this.fileList.length === 0) return 0
      return Math.round((this.uploadedCount / this.fileList.length) * 100)
    }
  },
  methods: {
    open() {
      this.visible = true
      this.step = 'select'
      this.fileList = []
      this.uploadedCount = 0
      this.uploadStatus = ''
    },
    handleClose() {
      if (this.cropper) {
        this.cropper.destroy()
        this.cropper = null
      }
    },
    triggerFileInput() {
      this.$refs.fileInput.click()
    },
    handleFileSelect(event) {
      const files = event.target.files
      this.addFiles(files)
      event.target.value = ''
    },
    handleDrop(event) {
      const files = event.dataTransfer.files
      this.addFiles(files)
    },
    addFiles(files) {
      if (!files || files.length === 0) return
      Array.from(files).forEach(file => {
        if (!file.type.startsWith('image/')) return
        const thumbUrl = URL.createObjectURL(file)
        this.fileList.push({
          file,
          thumbUrl,
          uploadStatus: 'pending',
          cropped: false,
          processedFile: null
        })
      })
    },
    formatSize(bytes) {
      if (bytes < 1024) return bytes + ' B'
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    },
    openCropper(index) {
      this.cropIndex = index
      const item = this.fileList[index]
      this.cropSrc = item.thumbUrl
      this.step = 'crop'
      this.$nextTick(() => {
        this.initCropper()
      })
    },
    initCropper() {
      if (this.cropper) {
        this.cropper.destroy()
      }
      this.cropper = new Cropper(this.$refs.cropImg, {
        viewMode: 2,
        dragMode: 'move',
        responsive: false,
        aspectRatio: this.cropAspectRatio,
        preview: this.$refs.cropPreview
      })
    },
    applyAspectRatio() {
      if (this.cropper) {
        this.cropper.setAspectRatio(this.cropAspectRatio)
      }
    },
    applyCrop() {
      if (!this.cropper) return
      const item = this.fileList[this.cropIndex]
      const canvas = this.cropper.getCroppedCanvas()
      const quality = this.compressQuality / 100
      const format = this.outputFormat

      // 处理圆形裁剪
      if (this.cropShape === 'circle') {
        const size = Math.min(canvas.width, canvas.height)
        const circleCanvas = document.createElement('canvas')
        circleCanvas.width = size
        circleCanvas.height = size
        const ctx = circleCanvas.getContext('2d')
        ctx.beginPath()
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
        ctx.closePath()
        ctx.clip()
        const offsetX = (size - canvas.width) / 2
        const offsetY = (size - canvas.height) / 2
        ctx.drawImage(canvas, offsetX, offsetY)
        circleCanvas.toBlob((blob) => {
          const processedFile = new File([blob], item.file.name.replace(/\.\w+$/, '.png'), { type: 'image/png' })
          item.processedFile = processedFile
          item.cropped = true
          URL.revokeObjectURL(item.thumbUrl)
          item.thumbUrl = URL.createObjectURL(blob)
          this.cropper.destroy()
          this.cropper = null
          this.step = 'select'
        }, 'image/png', quality)
      } else {
        canvas.toBlob((blob) => {
          const ext = format === 'image/jpeg' ? '.jpg' : format === 'image/png' ? '.png' : '.webp'
          const processedFile = new File([blob], item.file.name.replace(/\.\w+$/, ext), { type: format })
          item.processedFile = processedFile
          item.cropped = true
          URL.revokeObjectURL(item.thumbUrl)
          item.thumbUrl = URL.createObjectURL(blob)
          this.cropper.destroy()
          this.cropper = null
          this.step = 'select'
        }, format, quality)
      }
    },
    async compressImage(file) {
      // 原图上传模式，直接返回原文件
      if (this.uploadOriginal) return file

      // 如果已裁剪，直接返回处理后的文件
      const item = this.fileList.find(f => f.file === file)
      if (item && item.processedFile) return item.processedFile

      return new Promise((resolve) => {
        const img = new Image()
        img.onload = () => {
          let { width, height } = img
          // 限制最大宽度
          if (this.maxWidth > 0 && width > this.maxWidth) {
            const ratio = this.maxWidth / width
            width = this.maxWidth
            height = Math.round(height * ratio)
          }
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, width, height)
          const quality = this.compressQuality / 100
          canvas.toBlob((blob) => {
            const ext = this.outputFormat === 'image/jpeg' ? '.jpg' : this.outputFormat === 'image/png' ? '.png' : '.webp'
            resolve(new File([blob], file.name.replace(/\.\w+$/, ext), { type: this.outputFormat }))
          }, this.outputFormat, quality)
        }
        img.src = URL.createObjectURL(file)
      })
    },
    async startUpload() {
      this.step = 'upload'
      this.uploadedCount = 0
      this.uploadStatus = ''
      let failCount = 0
      const concurrency = 3

      for (let i = 0; i < this.fileList.length; i += concurrency) {
        const chunk = this.fileList.slice(i, i + concurrency)
        const results = await Promise.allSettled(
          chunk.map(async (item) => {
            const fileToUpload = await this.compressImage(item.file)
            const formData = new FormData()
            formData.append('file', fileToUpload)
            formData.append('albumId', this.albumId)
            const res = await upload(formData)
            item.uploadStatus = 'success'
            this.uploadedCount++
            return res
          })
        )
        results.forEach((r, idx) => {
          if (r.status === 'rejected') {
            chunk[idx].uploadStatus = 'error'
            failCount++
            this.uploadedCount++
          }
        })
      }

      if (failCount === 0) {
        this.uploadStatus = 'success'
      } else if (failCount === this.fileList.length) {
        this.uploadStatus = 'exception'
      } else {
        this.uploadStatus = 'success'
      }

      this.$emit('complete', {
        total: this.fileList.length,
        success: this.fileList.length - failCount,
        fail: failCount
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.upload-toolbar {
  margin-bottom: 16px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 6px;
}

.upload-settings {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.setting-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}

.setting-hint {
  font-size: 12px;
  color: #909399;
}

.upload-dropzone {
  border: 2px dashed var(--el-border-color);
  border-radius: 8px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.3s;
  margin-bottom: 16px;

  &:hover {
    border-color: var(--el-color-primary);
  }

  .dropzone-icon {
    font-size: 48px;
    color: #c0c4cc;
  }

  p {
    margin: 8px 0 0;
    color: #606266;
  }

  .dropzone-hint {
    font-size: 12px;
    color: #909399;
  }
}

.file-list {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  padding: 12px;
}

.file-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 13px;
  color: #606266;
}

.file-list-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
  max-height: 300px;
  overflow-y: auto;
}

.file-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding: 8px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;

  .el-button {
    position: absolute;
    top: 4px;
    right: 4px;
  }
}

.file-thumb {
  width: 80px;
  height: 80px;
  cursor: pointer;
  position: relative;
  border-radius: 4px;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &:hover .file-thumb-overlay {
    opacity: 1;
  }
}

.file-thumb-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.3s;

  .el-icon {
    font-size: 20px;
    margin-bottom: 2px;
  }
}

.file-item-info {
  text-align: center;
  margin-top: 6px;
  width: 100%;
}

.file-name {
  display: block;
  font-size: 11px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-size {
  font-size: 11px;
  color: #909399;
}

// 裁剪步骤
.crop-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 6px;
}

.crop-container {
  display: flex;
  gap: 20px;
}

.crop-main {
  flex: 1;
  height: 400px;
  background: #ebeef5;

  img {
    display: none;
  }
}

.crop-preview-area {
  width: 150px;

  h4 {
    font-weight: normal;
    font-size: 12px;
    color: #999;
    margin-bottom: 12px;
  }
}

.crop-preview-box {
  width: 150px;
  height: 150px;
  overflow: hidden;
  border: 1px solid #ebeef5;

  &.circle-preview {
    border-radius: 50%;
  }
}

.crop-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

// 上传进度步骤
.progress-summary {
  margin-bottom: 20px;

  .progress-text {
    text-align: center;
    margin-top: 8px;
    font-size: 14px;
    color: #606266;
  }
}

.progress-list {
  max-height: 300px;
  overflow-y: auto;
}

.progress-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);

  &:last-child {
    border-bottom: none;
  }
}

.progress-thumb {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 4px;
}

.progress-name {
  flex: 1;
  font-size: 13px;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.progress-icon {
  font-size: 20px;

  &.success { color: var(--el-color-success); }
  &.error { color: var(--el-color-danger); }
  &.pending { color: var(--el-color-primary); }
}
</style>
