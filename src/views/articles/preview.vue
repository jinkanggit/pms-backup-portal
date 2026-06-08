<template>
	<div class="preview-page">
		<div class="preview-header">
			<div class="header-left">
				<span class="site-name">个人博客</span>
			</div>
			<div class="header-right">
				<el-button size="small" @click="handleClose">关闭预览</el-button>
			</div>
		</div>

		<div class="preview-container" v-if="article.title">
				<div v-if="loading" style="text-align:center;padding:60px 0;">
					<el-icon class="is-loading" :size="32"><el-icon-loading /></el-icon>
					<p style="color:#909399;margin-top:12px;">加载中...</p>
				</div>
				<article v-else class="article-detail">
				<!-- 封面图 -->
				<div class="article-cover" v-if="article.imageUrl">
					<img :src="article.imageUrl" alt="封面" />
				</div>

				<!-- 文章头部 -->
				<header class="article-header">
					<h1 class="article-title">{{ article.title }}</h1>
					<div class="article-meta">
						<span class="meta-item" v-if="article.categoryName">
							<el-icon><Folder /></el-icon>
							{{ article.categoryName }}
						</span>
						<span class="meta-item" v-if="article.tagNameList && article.tagNameList.length">
							<el-icon><PriceTag /></el-icon>
							{{ article.tagNameList.join(' / ') }}
						</span>
						<span class="meta-item">
							<el-icon><Calendar /></el-icon>
							{{ formatDate(article.updateTime || article.createTime) }}
						</span>
					</div>
					<p class="article-desc" v-if="article.description">{{ article.description }}</p>
				</header>

				<!-- 文章内容 -->
				<div class="article-content" v-html="article.content"></div>
			</article>
		</div>

		<!-- 空状态 -->
		<div class="preview-empty" v-else>
			<el-empty description="暂无文章内容可预览">
				<el-button type="primary" @click="handleClose">返回</el-button>
			</el-empty>
		</div>
	</div>
</template>

<script>
import { Folder, PriceTag, Calendar } from '@element-plus/icons-vue'
import { getArticleById } from '@/api/article'

export default {
	name: 'articlePreview',
	components: { Folder, PriceTag, Calendar },
	data() {
		return {
			loading: false,
			article: {
				title: '',
				content: '',
				description: '',
				categoryName: '',
				tagNameList: [],
				imageUrl: '',
				createTime: '',
				updateTime: ''
			}
		}
	},
	mounted() {
		const articleId = this.$route.query.articleId
		if (articleId) {
			this.loading = true
			getArticleById(articleId).then(res => {
				if (res && res.data) {
					this.article = res.data
					this.article.content = this.renderContent(this.article.content)
				}
			}).catch(() => {
				// 后端获取失败，尝试从localStorage兼容旧方式
				this.loadFromLocalStorage()
			}).finally(() => {
				this.loading = false
			})
		} else {
			// 无articleId参数，尝试从localStorage兼容旧方式
			this.loadFromLocalStorage()
		}
	},
	methods: {
		loadFromLocalStorage() {
			const data = localStorage.getItem('previewArticle')
			if (data) {
				try {
					this.article = JSON.parse(data)
				} catch (e) {
					this.article.content = localStorage.getItem('articleContent') || ''
					this.article.title = localStorage.getItem('articleTitle') || ''
				}
			}
			this.article.content = this.renderContent(this.article.content)
		},
		renderContent(content) {
			if (!content) return ''
			// 如果已经是 HTML 格式，直接返回
			if (content.trim().startsWith('<')) return content
			// 尝试解析为 Slate JSON 格式
			try {
				const nodes = JSON.parse(content)
				if (Array.isArray(nodes)) {
					return this.slateToHtml(nodes)
				}
			} catch (e) {
				// 不是 JSON，当作纯文本
			}
			return content
		},
		slateToHtml(nodes) {
			return nodes.map(node => this.renderNode(node)).join('')
		},
		renderNode(node) {
			if (!node) return ''
			// 纯文本节点
			if (node.text !== undefined) {
				let text = this.escapeHtml(node.text)
				if (node.bold) text = `<strong>${text}</strong>`
				if (node.italic) text = `<em>${text}</em>`
				if (node.underline) text = `<u>${text}</u>`
				if (node.strikethrough) text = `<del>${text}</del>`
				if (node.code) text = `<code>${text}</code>`
				return text
			}
			// 元素节点
			const children = node.children ? node.children.map(c => this.renderNode(c)).join('') : ''
			const type = node.type || 'paragraph'
			switch (type) {
				case 'header1':
				case 'heading1':
					return `<h1>${children}</h1>`
				case 'header2':
				case 'heading2':
					return `<h2>${children}</h2>`
				case 'header3':
				case 'heading3':
					return `<h3>${children}</h3>`
				case 'header4':
				case 'heading4':
					return `<h4>${children}</h4>`
				case 'header5':
				case 'heading5':
					return `<h5>${children}</h5>`
				case 'header6':
				case 'heading6':
					return `<h6>${children}</h6>`
				case 'paragraph':
					return `<p>${children}</p>`
				case 'blockquote':
					return `<blockquote>${children}</blockquote>`
				case 'code-block':
					return `<pre><code>${children}</code></pre>`
				case 'bulleted-list':
					return `<ul>${children}</ul>`
				case 'numbered-list':
					return `<ol>${children}</ol>`
				case 'list-item':
					return `<li>${children}</li>`
				case 'link':
					return `<a href="${node.url || '#'}" target="_blank">${children}</a>`
				case 'image':
					return `<img src="${node.url || ''}" alt="${node.alt || ''}" />`
				case 'table':
					return `<table>${children}</table>`
				case 'table-row':
					return `<tr>${children}</tr>`
				case 'table-cell':
					return `<td>${children}</td>`
				case 'th':
					return `<th>${children}</th>`
				default:
					return `<p>${children}</p>`
			}
		},
		escapeHtml(text) {
			const div = document.createElement('div')
			div.textContent = text
			return div.innerHTML
		},
		formatDate(dateStr) {
			if (!dateStr) return new Date().toLocaleDateString('zh-CN')
			const d = new Date(dateStr)
			return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
		},
		handleClose() {
			window.close()
		}
	}
}
</script>

<style lang="scss" scoped>
.preview-page {
	min-height: 100vh;
	background: #f5f7f9;
}

.preview-header {
	position: sticky;
	top: 0;
	z-index: 100;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0 24px;
	height: 56px;
	background: #fff;
	border-bottom: 1px solid #ebeef5;
	box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);

	.site-name {
		font-size: 18px;
		font-weight: 600;
		color: #303133;
		letter-spacing: 0.5px;
	}
}

.preview-container {
	max-width: 800px;
	margin: 32px auto;
	padding: 0 16px 30px;
}

.article-detail {
	background: #fff;
	border-radius: 12px;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
	overflow: hidden;
}

.article-cover {
	width: 100%;
	max-height: 420px;
	overflow: hidden;

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
}

.article-header {
	padding: 40px 48px 0;
}

.article-title {
	font-size: 28px;
	font-weight: 700;
	color: #1a1a1a;
	line-height: 1.4;
	margin: 0 0 20px;
	letter-spacing: 0.3px;
}

.article-meta {
	display: flex;
	flex-wrap: wrap;
	gap: 16px;
	margin-bottom: 16px;

	.meta-item {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 14px;
		color: #909399;

		.el-icon {
			font-size: 15px;
		}
	}
}

.article-desc {
	font-size: 15px;
	color: #606266;
	line-height: 1.7;
	padding: 16px 20px;
	margin: 8px 0 0;
	background: #f8f9fb;
	border-left: 3px solid #409eff;
	border-radius: 0 8px 8px 0;
}

.article-content {
	padding: 32px 48px 48px;
	font-size: 16px;
	line-height: 1.8;
	color: #333;
	word-break: break-word;

	:deep(h1) {
		font-size: 24px;
		font-weight: 700;
		color: #1a1a1a;
		margin: 32px 0 16px;
		padding-bottom: 8px;
		border-bottom: 1px solid #eee;
	}

	:deep(h2) {
		font-size: 22px;
		font-weight: 700;
		color: #1a1a1a;
		margin: 28px 0 14px;
	}

	:deep(h3) {
		font-size: 19px;
		font-weight: 600;
		color: #1a1a1a;
		margin: 24px 0 12px;
	}

	:deep(h4) {
		font-size: 17px;
		font-weight: 600;
		color: #333;
		margin: 20px 0 10px;
	}

	:deep(p) {
		margin: 0 0 16px;
	}

	:deep(img) {
		max-width: 100%;
		height: auto;
		border-radius: 8px;
		margin: 12px 0;
		display: block;
	}

	:deep(blockquote) {
		margin: 16px 0;
		padding: 12px 20px;
		border-left: 4px solid #409eff;
		background: #f8f9fb;
		color: #606266;
		border-radius: 0 6px 6px 0;

		p {
			margin: 0;
		}
	}

	:deep(pre) {
		background: #1e1e1e;
		color: #d4d4d4;
		padding: 16px 20px;
		border-radius: 8px;
		overflow-x: auto;
		margin: 16px 0;
		font-size: 14px;
		line-height: 1.6;

		code {
			background: none;
			padding: 0;
			color: inherit;
		}
	}

	:deep(code) {
		background: #f0f2f5;
		padding: 2px 6px;
		border-radius: 4px;
		font-size: 14px;
		color: #c7254e;
	}

	:deep(ul), :deep(ol) {
		padding-left: 24px;
		margin: 0 0 16px;
	}

	:deep(li) {
		margin: 4px 0;
	}

	:deep(table) {
		width: 100%;
		border-collapse: collapse;
		margin: 16px 0;

		th, td {
			border: 1px solid #ebeef5;
			padding: 10px 14px;
			text-align: left;
		}

		th {
			background: #f5f7fa;
			font-weight: 600;
		}
	}

	:deep(a) {
		color: #409eff;
		text-decoration: none;

		&:hover {
			text-decoration: underline;
		}
	}

	:deep(hr) {
		border: none;
		border-top: 1px solid #ebeef5;
		margin: 24px 0;
	}
}

.preview-empty {
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: 60vh;
}

@media (max-width: 768px) {
	.preview-container {
		margin: 16px auto;
	}

	.article-header {
		padding: 24px 20px 0;
	}

	.article-title {
		font-size: 22px;
	}

	.article-content {
		padding: 24px 20px 32px;
		font-size: 15px;
	}
}
</style>
