<template>
  <div class="rss-raw-content-container">
    <!-- 订阅源选择器 -->
    <el-card shadow="hover" class="section-card">
      <template #header>
        <div class="clearfix">
          <span>订阅源选择</span>
        </div>
      </template>
      <el-row :gutter="16" align="middle">
        <el-col :span="12">
          <el-select
            v-model="selectedSourceId"
            filterable
            placeholder="选择订阅源"
            style="width: 400px"
            size="small"
            :loading="sourceLoading"
          >
            <el-option
              v-for="item in sourceList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-col>
        <el-col :span="12">
          <el-button
            type="primary"
            size="small"
            :loading="xmlLoading"
            :disabled="!selectedSourceId"
            @click="handleFetchXml"
          >获取内容</el-button>
          <el-button
            size="small"
            :loading="metaLoading"
            :disabled="!selectedSourceId"
            @click="handleFetchMeta"
          >获取元数据</el-button>
          <el-button
            type="warning"
            size="small"
            :loading="fetchLoading"
            :disabled="!selectedSourceId"
            @click="handleManualFetch"
          >手动抓取</el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 元数据信息 -->
    <el-card v-if="feedMeta" shadow="hover" class="section-card">
      <template #header>
        <div class="clearfix">
          <span>频道元数据</span>
        </div>
      </template>
      <el-descriptions border size="small">
        <el-descriptions-item label="频道标题">{{ feedMeta.feedTitle }}</el-descriptions-item>
        <el-descriptions-item label="链接">
          <a :href="feedMeta.feedLink" target="_blank" class="feed-link">{{ feedMeta.feedLink }}</a>
        </el-descriptions-item>
        <el-descriptions-item label="语言">{{ feedMeta.feedLanguage }}</el-descriptions-item>
        <el-descriptions-item label="最后构建">{{ feedMeta.lastBuildDate }}</el-descriptions-item>
        <el-descriptions-item label="条目数">{{ feedMeta.entryCount }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 手动抓取结果 -->
    <el-card v-if="fetchResult" shadow="hover" class="section-card">
      <template #header>
        <div class="clearfix">
          <span>抓取结果</span>
        </div>
      </template>
      <el-descriptions border size="small">
        <el-descriptions-item label="HTTP状态码">
          <el-tag :type="httpStatusTagType(fetchResult.httpStatus)" size="small">
            {{ fetchResult.httpStatus }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="响应耗时">{{ fetchResult.durationMs }}ms</el-descriptions-item>
        <el-descriptions-item label="新增文章">{{ fetchResult.newArticleCount }}</el-descriptions-item>
        <el-descriptions-item label="跳过文章">{{ fetchResult.skippedCount }}</el-descriptions-item>
        <el-descriptions-item label="健康状态">{{ fetchResult.healthStatus }}</el-descriptions-item>
        <el-descriptions-item v-if="fetchResult.errorMessage" label="错误信息">
          <span class="error-text">{{ fetchResult.errorMessage }}</span>
        </el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 原始 XML 内容 -->
    <el-card v-if="xmlContent" shadow="hover" class="section-card">
      <template #header>
        <div class="clearfix">
          <span>原始 XML 内容</span>
          <el-button
            type="primary"
            size="small"
            style="float: right"
            @click="handleCopy"
          >复制</el-button>
        </div>
      </template>
      <XmlHighlighter :xml="xmlContent" />
    </el-card>
  </div>
</template>

<script>
import { ElMessage } from 'element-plus'
import { getRssSourceList, getRssRawContent, getRssSourceMeta, refreshRssSource } from '@/api/rss'
import XmlHighlighter from './components/XmlHighlighter.vue'

export default {
  name: 'RssRawContent',

  components: {
    XmlHighlighter
  },

  data() {
    return {
      sourceList: [],
      selectedSourceId: null,
      xmlContent: '',
      feedMeta: null,
      fetchResult: null,
      sourceLoading: false,
      xmlLoading: false,
      metaLoading: false,
      fetchLoading: false
    }
  },

  created() {
    this.fetchSources()
  },

  methods: {
    async fetchSources() {
      this.sourceLoading = true
      try {
        const response = await getRssSourceList({ body: {}, page: 1, size: 999 })
        if (response && response.code === 200) {
          this.sourceList = response.data.result || []
        }
      } catch (error) {
        ElMessage.error('获取订阅源列表失败')
      } finally {
        this.sourceLoading = false
      }
    },

    async handleFetchXml() {
      if (!this.selectedSourceId) return
      this.xmlLoading = true
      try {
        const response = await getRssRawContent(this.selectedSourceId)
        if (response && response.code === 200) {
          this.xmlContent = response.data
        } else {
          ElMessage.error(response.msg || '获取XML内容失败')
        }
      } catch (error) {
        ElMessage.error('获取XML内容失败')
      } finally {
        this.xmlLoading = false
      }
    },

    async handleFetchMeta() {
      if (!this.selectedSourceId) return
      this.metaLoading = true
      try {
        const response = await getRssSourceMeta(this.selectedSourceId)
        if (response && response.code === 200) {
          this.feedMeta = response.data
        } else {
          ElMessage.error(response.msg || '获取元数据失败')
        }
      } catch (error) {
        ElMessage.error('获取元数据失败')
      } finally {
        this.metaLoading = false
      }
    },

    async handleManualFetch() {
      if (!this.selectedSourceId) return
      this.fetchLoading = true
      try {
        const response = await refreshRssSource(this.selectedSourceId)
        if (response && response.code === 200) {
          this.fetchResult = response.data
          ElMessage.success('抓取完成')
        } else {
          ElMessage.error(response.msg || '抓取失败')
        }
      } catch (error) {
        ElMessage.error('抓取失败')
      } finally {
        this.fetchLoading = false
      }
    },

    handleCopy() {
      navigator.clipboard.writeText(this.xmlContent).then(() => {
        ElMessage.success('复制成功')
      }).catch(() => {
        ElMessage.error('复制失败')
      })
    },

    httpStatusTagType(status) {
      if (status === 200) return 'success'
      if (status === 304) return 'info'
      return 'danger'
    }
  }
}
</script>

<style scoped>
.rss-raw-content-container {
  padding: 16px;
}

.section-card {
  margin-bottom: 16px;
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

.feed-link {
  color: #409eff;
  text-decoration: none;
}

.feed-link:hover {
  text-decoration: underline;
}

.error-text {
  color: #f56c6c;
}

:deep(.el-card__header) {
  padding: 8px 15px;
  line-height: 1.4;
}

:deep(.el-card__body) {
  padding: 12px 15px;
}
</style>
