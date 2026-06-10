<template>
    <div class="article-detail-container" :class="{ 'dark-mode': darkMode }">
        <!-- 顶部工具栏 -->
        <div class="toolbar">
            <div class="toolbar-left">
                <el-button @click="goBack" icon="el-icon-arrow-left">返回</el-button>
            </div>
            <div class="toolbar-center">
                <el-tooltip content="前一篇 (K/↑)" placement="bottom">
                    <el-button :disabled="!prevArticleId" icon="el-icon-arrow-up" circle @click="goToPrev"></el-button>
                </el-tooltip>
                <el-tooltip content="后一篇 (J/↓)" placement="bottom">
                    <el-button :disabled="!nextArticleId" icon="el-icon-arrow-down" circle @click="goToNext"></el-button>
                </el-tooltip>
                <el-tooltip content="收藏 (S)" placement="bottom">
                    <el-button :type="isStarred ? 'danger' : 'default'" :icon="isStarred ? 'el-icon-star-off' : 'el-icon-star-on'" circle @click="toggleStar"></el-button>
                </el-tooltip>
                <el-tooltip content="原文 (O)" placement="bottom">
                    <el-button icon="el-icon-link" circle @click="openOriginal"></el-button>
                </el-tooltip>
                <el-divider direction="vertical"></el-divider>
                <el-switch v-model="darkMode" active-text="夜间" inactive-text="日间"></el-switch>
                <el-divider direction="vertical"></el-divider>
                <el-select v-model="fontSize" style="width: 100px" size="small">
                    <el-option label="14px" :value="14"></el-option>
                    <el-option label="16px" :value="16"></el-option>
                    <el-option label="18px" :value="18"></el-option>
                    <el-option label="20px" :value="20"></el-option>
                </el-select>
            </div>
            <div class="toolbar-right">
                <el-dropdown @command="handleExport">
                    <el-button icon="el-icon-download">导出</el-button>
                    <template #dropdown>
                        <el-dropdown-menu>
                            <el-dropdown-item command="markdown">Markdown</el-dropdown-item>
                        </el-dropdown-menu>
                    </template>
                </el-dropdown>
            </div>
        </div>

        <!-- 文章内容 -->
        <article class="article-body" ref="contentRef">
            <header class="article-header">
                <h1>{{ article?.title }}</h1>
                <div class="meta-info">
                    <span class="source">
                        <img v-if="article?.sourceFavicon" :src="article.sourceFavicon" class="favicon">
                        {{ article?.sourceName }}
                    </span>
                    <span class="separator">·</span>
                    <span class="date">{{ formatDate(article?.publishedAt) }}</span>
                    <span v-if="article?.author" class="separator">·</span>
                    <span v-if="article?.author" class="author">{{ article.author }}</span>
                </div>
                <div v-if="article?.thumbnailUrl" class="thumbnail">
                    <img :src="article.thumbnailUrl" :alt="article.title">
                </div>
            </header>

            <div 
                class="article-content" 
                :style="{ fontSize: fontSize + 'px' }" 
                v-html="sanitizedContent"
                ref="articleContentRef"
            ></div>

            <footer class="article-footer">
                <div v-if="readingProgress" class="progress-info">
                    上次阅读到 {{ Math.round(readingProgress.scrollPercent) }}%
                    <el-button size="small" @click="restorePosition">恢复位置</el-button>
                </div>
            </footer>
        </article>

        <!-- 键盘导航提示 -->
        <div class="keyboard-hints">
            J/K/↑/↓: 导航文章 | O: 打开原文 | S: 收藏 | ESC: 返回列表
        </div>
    </div>
</template>

<script>
import { getRssArticleDetail, markArticleAsRead, toggleArticleStar, exportArticle, recordRead } from '@/api/rss'
import DOMPurify from 'dompurify'

export default {
    name: 'RssArticleDetail',
    data() {
        return {
            articleId: null,
            article: null,
            darkMode: false,
            fontSize: 16,
            isStarred: false,
            prevArticleId: null,
            nextArticleId: null,
            readingProgress: null,
            exportMenuVisible: false,
            contentScrollTop: 0,
            startReadTime: 0,
            scrollTimer: null
        }
    },
    computed: {
        sanitizedContent() {
            if (!this.article) return ''
            return DOMPurify.sanitize(this.article.content || this.article.summary || '')
        }
    },
    async created() {
        this.articleId = this.$route.params.id
        this.startReadTime = Date.now()
        await this.loadArticle()
        this.setupKeyboardListeners()
    },
    mounted() {
        window.addEventListener('scroll', this.handleScroll)
    },
    beforeUnmount() {
        this.saveReadingProgress()
        this.removeKeyboardListeners()
        window.removeEventListener('scroll', this.handleScroll)
        this.sendReadRecord()
    },
    deactivated() {
        this.saveReadingProgress()
        this.sendReadRecord()
    },
    methods: {
        async loadArticle() {
            try {
                const response = await getRssArticleDetail(this.articleId)
                this.article = response.data
                this.isStarred = this.article.isStarred
                
                // 标记为已读
                if (!this.article.isRead) {
                    await markArticleAsRead(this.articleId)
                    this.article.isRead = true
                }

                // 记录阅读（进入页面时即记录）
                recordRead(this.articleId, 0, 0).catch(() => {})

                // 加载阅读进度
                this.loadReadingProgress()

                // 查找相邻文章
                this.findAdjacentArticles()
            } catch (error) {
                this.$message.error('加载文章失败')
                console.error(error)
            }
        },
        formatDate(dateStr) {
            if (!dateStr) return ''
            const date = new Date(dateStr)
            return date.toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'long'
            })
        },
        goBack() {
            this.$router.back()
        },
        goToPrev() {
            if (this.prevArticleId) {
                this.switchArticle(this.prevArticleId)
            }
        },
        goToNext() {
            if (this.nextArticleId) {
                this.switchArticle(this.nextArticleId)
            }
        },
        async switchArticle(newId) {
            this.saveReadingProgress()
            this.sendReadRecord()
            this.articleId = newId
            this.startReadTime = Date.now()
            this.readingProgress = null
            window.scrollTo(0, 0)
            await this.loadArticle()
        },
        openOriginal() {
            if (this.article?.link) {
                window.open(this.article.link, '_blank')
            }
        },
        async toggleStar() {
            try {
                await toggleArticleStar(this.articleId)
                this.isStarred = !this.isStarred
                this.$message.success(this.isStarred ? '已收藏' : '已取消收藏')
            } catch (error) {
                this.$message.error('操作失败')
            }
        },
        setupKeyboardListeners() {
            window.addEventListener('keydown', this.handleKeydown)
        },
        removeKeyboardListeners() {
            window.removeEventListener('keydown', this.handleKeydown)
        },
        handleKeydown(e) {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
            
            switch (e.key.toLowerCase()) {
                case 'j':
                case 'arrowdown':
                    e.preventDefault()
                    this.goToNext()
                    break
                case 'k':
                case 'arrowup':
                    e.preventDefault()
                    this.goToPrev()
                    break
                case 'o':
                    this.openOriginal()
                    break
                case 's':
                    this.toggleStar()
                    break
                case 'escape':
                    this.goBack()
                    break
            }
        },
        loadReadingProgress() {
            try {
                const saved = localStorage.getItem(`rss_reading_${this.articleId}`)
                if (saved) {
                    this.readingProgress = JSON.parse(saved)
                }
            } catch (e) {
                console.error('加载阅读进度失败', e)
            }
        },
        saveReadingProgress() {
            const scrollPercent = ((window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100)
            
            const progress = {
                scrollPercent: Math.min(100, Math.max(0, scrollPercent)),
                lastReadAt: new Date().toISOString(),
                duration: (Date.now() - this.startReadTime) / 1000
            }
            
            try {
                localStorage.setItem(`rss_reading_${this.articleId}`, JSON.stringify(progress))
            } catch (e) {
                console.error('保存阅读进度失败', e)
            }
        },
        restorePosition() {
            if (!this.readingProgress) return
            const targetScroll = (document.body.scrollHeight - window.innerHeight) * (this.readingProgress.scrollPercent / 100)
            window.scrollTo(0, targetScroll)
        },
        findAdjacentArticles() {
            const articleList = JSON.parse(sessionStorage.getItem('rss_article_list') || '[]')
            const currentIndex = articleList.findIndex(a => a.id === parseInt(this.articleId))
            
            if (currentIndex > 0) {
                this.prevArticleId = articleList[currentIndex - 1].id
            }
            if (currentIndex < articleList.length - 1) {
                this.nextArticleId = articleList[currentIndex + 1].id
            }
        },
        handleScroll() {
            if (this.scrollTimer) {
                clearTimeout(this.scrollTimer)
            }
            this.scrollTimer = setTimeout(() => {
                this.saveReadingProgress()
            }, 500)
        },
        async sendReadRecord() {
            try {
                const contentEl = this.$refs.articleContentRef
                if (!contentEl) return
                
                const scrollPercent = ((window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100)
                const readDuration = Math.floor((Date.now() - this.startReadTime) / 1000)
                
                await recordRead(this.articleId, readDuration, Math.min(100, Math.max(0, scrollPercent)))
            } catch (error) {
                console.error('记录阅读失败', error)
            }
        },
        async handleExport(format) {
            try {
                const response = await exportArticle(this.articleId, format)
                const url = window.URL.createObjectURL(new Blob([response.data]))
                const link = document.createElement('a')
                link.href = url
                const sanitizedTitle = (this.article.title || 'article').replace(/[/?<>\\:*|"]/g, '_')
                const ext = format === 'markdown' ? 'md' : format
                link.setAttribute('download', `${sanitizedTitle}.${ext}`)
                document.body.appendChild(link)
                link.click()
                link.remove()
                window.URL.revokeObjectURL(url)
                this.$message.success('导出成功')
            } catch (error) {
                console.error(error)
                this.$message.error('导出失败')
            }
        }
    }
}
</script>

<style lang="scss" scoped>
.article-detail-container {
    min-height: 100vh;
    background: #f5f7fa;
    padding-bottom: 80px;
    transition: background 0.3s;

    &.dark-mode {
        background: #141414;
        color: #e4e4e4;
    }
}

.toolbar {
    position: sticky;
    top: 0;
    z-index: 100;
    background: white;
    padding: 12px 20px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
    display: flex;
    align-items: center;
    justify-content: space-between;

    .dark-mode & {
        background: #1f1f1f;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
    }

    .toolbar-left,
    .toolbar-center,
    .toolbar-right {
        display: flex;
        align-items: center;
        gap: 10px;
    }
}

.article-body {
    max-width: 800px;
    margin: 40px auto;
    padding: 0 20px;

    .article-header {
        margin-bottom: 30px;
        border-bottom: 1px solid #e0e0e0;
        padding-bottom: 20px;

        .dark-mode & {
            border-color: #333;
        }

        h1 {
            font-size: 28px;
            font-weight: 700;
            line-height: 1.4;
            margin-bottom: 15px;
            color: #303133;

            .dark-mode & {
                color: #fff;
            }
        }

        .meta-info {
            display: flex;
            align-items: center;
            gap: 12px;
            flex-wrap: wrap;
            color: #909399;
            font-size: 13px;

            .dark-mode & {
                color: #a6a6a6;
            }

            .source {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                font-weight: 500;

                .favicon {
                    width: 16px;
                    height: 16px;
                    border-radius: 3px;
                }
            }

            .separator {
                color: #dcdfe6;
            }
        }

        .thumbnail {
            margin-top: 20px;
            img {
                max-width: 100%;
                border-radius: 8px;
            }
        }
    }

    .article-content {
        line-height: 1.8;
        color: #606266;
        word-wrap: break-word;

        .dark-mode & {
            color: #c9c9c9;
        }

        :deep(img) {
            max-width: 100%;
            border-radius: 6px;
            margin: 15px 0;
        }

        :deep(p) {
            margin: 0 0 16px 0;
        }

        :deep(h1), :deep(h2), :deep(h3), :deep(h4), :deep(h5), :deep(h6) {
            margin: 24px 0 12px;
            font-weight: 600;
            line-height: 1.4;

            .dark-mode & {
                color: #fff;
            }
        }

        :deep(a) {
            color: #409eff;
            text-decoration: none;

            .dark-mode & {
                color: #66b1ff;
            }

            &:hover {
                text-decoration: underline;
            }
        }

        :deep(blockquote) {
            border-left: 4px solid #409eff;
            padding-left: 16px;
            margin: 16px 0;
            color: #909399;
            background: #f5f7fa;

            .dark-mode & {
                background: #2a2a2a;
                color: #a6a6a6;
            }
        }

        :deep(code) {
            background: #f0f2f5;
            padding: 2px 6px;
            border-radius: 4px;
            font-family: Consolas, Monaco, 'Courier New', monospace;
            font-size: 0.9em;

            .dark-mode & {
                background: #2a2a2a;
                color: #e5e5e5;
            }
        }

        :deep(pre) {
            background: #282c34;
            padding: 16px;
            border-radius: 8px;
            overflow-x: auto;
            margin: 12px 0;
            font-size: 13px;
            line-height: 1.6;

            code {
                background: transparent;
                padding: 0;
                color: #abb2bf;
            }
        }

        :deep(ul), :deep(ol) {
            padding-left: 24px;
        }

        :deep(table) {
            border-collapse: collapse;
            width: 100%;
            margin: 16px 0;

            th, td {
                border: 1px solid #e0e0e0;
                padding: 8px 12px;
                text-align: left;

                .dark-mode & {
                    border-color: #333;
                }
            }

            th {
                background: #f5f7fa;
                font-weight: 600;

                .dark-mode & {
                    background: #2a2a2a;
                }
            }
        }
    }

    .article-footer {
        margin-top: 40px;
        padding-top: 20px;
        border-top: 1px solid #e0e0e0;

        .dark-mode & {
            border-color: #333;
        }

        .progress-info {
            display: flex;
            align-items: center;
            gap: 10px;
            color: #909399;
            font-size: 13px;

            .dark-mode & {
                color: #a6a6a6;
            }
        }
    }
}

.keyboard-hints {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.7);
    color: white;
    padding: 10px 20px;
    border-radius: 20px;
    font-size: 13px;
    opacity: 0;
    transition: opacity 0.3s;
    pointer-events: none;

    .article-detail-container:hover & {
        opacity: 0.8;
    }

    .dark-mode & {
        background: rgba(255, 255, 255, 0.15);
    }
}
</style>
