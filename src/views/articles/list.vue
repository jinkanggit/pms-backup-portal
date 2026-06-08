<template>
	<el-main>
		<el-card shadow="never">
			<template #header>
				<div class="card-header">
					<span>文章列表</span>
				</div>
			</template>

			<div class="filter-bar">
				<el-select clearable size="default" v-model="categoryId" filterable placeholder="请选择分类" style="width: 160px; margin-right: 8px;">
					<el-option v-for="item in categoryList" :key="item.id" :label="item.categoryName" :value="item.categoryId" />
				</el-select>
				<el-select clearable v-model="artStatus" placeholder="请选择文章类型" size="default" style="width: 140px; margin-right: 8px;">
					<el-option v-for="item in typeList" :key="item.value" :label="item.label" :value="item.value" />
				</el-select>
				<el-input clearable v-model="title" prefix-icon="el-icon-search" size="default" placeholder="请输入文章名"
					style="width: 200px; margin-right: 8px;" @keyup.enter="searchArticles" />
				<el-button type="primary" size="default" icon="el-icon-search" @click="searchArticles">搜索</el-button>
				<el-button size="default" icon="el-icon-refresh" @click="refresh">刷新</el-button>
				<el-button type="success" size="default" icon="el-icon-plus" @click="addArticle">新增</el-button>
			</div>

			<el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%; margin-top: 16px;" size="default">
				<el-table-column align="center" label="ID" width="60">
					<template #default="scope">
						{{ scope.row.articleId }}
					</template>
				</el-table-column>

				<el-table-column label="封面" width="80" align="center">
					<template #default="scope">
						<img v-if="scope.row.imageUrl" class="article-cover" :src="scope.row.imageUrl" />
						<div v-else class="article-cover-placeholder">{{ (scope.row.title || '文').charAt(0) }}</div>
					</template>
				</el-table-column>

				<el-table-column prop="title" label="标题" align="center" min-width="150" show-overflow-tooltip />

				<el-table-column prop="categoryName" label="分类" width="90" align="center" />

				<el-table-column prop="tagList" label="标签" width="130" align="center">
					<template #default="scope">
						<el-tooltip v-if="scope.row.tagList && scope.row.tagList.length > 0" placement="top" effect="light" :disabled="scope.row.tagList.length <= 2">
							<template #content>
								<div v-for="item of scope.row.tagList" :key="item.id" style="margin-bottom: 4px;">
									{{ item.tagName }}
								</div>
							</template>
							<span class="tag-cell">
								<el-tag v-for="item of scope.row.tagList.slice(0, 2)" :key="item.id" size="small" style="margin-right: 3px;">
									{{ item.tagName }}
								</el-tag>
								<span v-if="scope.row.tagList.length > 2" style="color: #909399; font-size: 12px;">+{{ scope.row.tagList.length - 2 }}</span>
							</span>
						</el-tooltip>
					</template>
				</el-table-column>

				<el-table-column prop="totalWords" label="字数" width="60" align="center">
					<template #default="scope">
						{{ scope.row.totalWords || 0 }}
					</template>
				</el-table-column>

				<el-table-column prop="description" label="描述" align="center" min-width="120" show-overflow-tooltip />

				<el-table-column prop="artStatus" label="状态" width="80" align="center">
					<template #default="scope">
						<el-tag v-if="scope.row.artStatus == 'PUBLISH'" type="success" size="small">发布</el-tag>
						<el-tag v-if="scope.row.artStatus == 'ONLYME'" type="info" size="small">仅我</el-tag>
						<el-tag v-if="scope.row.artStatus == 'DRAFT'" type="warning" size="small">草稿</el-tag>
					</template>
				</el-table-column>

				<el-table-column prop="emailSendStatus" label="邮件发送" width="100" align="center">
					<template #default="scope">
						<el-tag v-if="scope.row.emailSendStatus === 2" type="success" size="small">发送成功</el-tag>
						<el-tag v-else-if="scope.row.emailSendStatus === 1" type="warning" size="small">已发送</el-tag>
						<span v-else>-</span>
					</template>
				</el-table-column>

				<el-table-column align="center" label="操作" width="200">
					<template #default="scope">
						<div class="action-buttons">
							<el-button type="success" size="small" icon="el-icon-view" @click="previewArticle(scope.row)">预览</el-button>
							<el-button type="primary" size="small" icon="el-icon-edit"
								@click="$router.push({ name: 'articlesAdd', params: { articleId: scope.row.articleId } })">编辑</el-button>
							<el-dropdown trigger="click" @command="(cmd) => handleAction(cmd, scope.row)">
								<el-button size="small">
									更多<el-icon class="el-icon--right"><el-icon-arrow-down /></el-icon>
								</el-button>
								<template #dropdown>
									<el-dropdown-menu>
										<el-dropdown-item v-if="scope.row.artStatus == 'DRAFT'" command="publish" icon="el-icon-upload">发布</el-dropdown-item>
										<el-dropdown-item command="delete" icon="el-icon-delete">删除</el-dropdown-item>
									</el-dropdown-menu>
								</template>
							</el-dropdown>
						</div>
					</template>
				</el-table-column>
			</el-table>

			<div class="pagination-container">
				<el-pagination background @size-change="handleSizeChange" @current-change="handleCurrentChange"
					:current-page="listQuery.page" :page-size="listQuery.size" :total="count"
					:page-sizes="[10, 20, 30]" layout="total, sizes, prev, pager, next, jumper" />
			</div>
		</el-card>
	</el-main>
</template>

<script>
import { articleList, deleteArticle, addArticle } from '@/api/article'
import { getCategory } from '@/api/category'
import { getTagByName } from '@/api/tag'
import { ElMessage, ElMessageBox } from 'element-plus'

export default {
	name: 'articleList',
	created() {
		this.getList()
		this.getCategoriesList()
		this.getTagsList()
	},
	data() {
		return {
			list: null,
			listLoading: true,
			count: 0,
			listQuery: {
				page: 1,
				size: 10,
				categoryId: null,
				artStatus: null,
				title: null
			},
			categoryId: null,
			categoryList: [],
			tagId: null,
			tagList: [],
			title: null,
			typeList: [
				{ value: 'PUBLISH', label: '发布' },
				{ value: 'ONLYME', label: '仅我可见' },
				{ value: 'DRAFT', label: '草稿' }
			],
			artStatus: null
		}
	},
	methods: {
		refresh() {
			this.getList()
		},
		getList() {
			this.listLoading = true
			this.listQuery.categoryId = this.categoryId
			this.listQuery.title = this.title
			this.listQuery.artStatus = this.artStatus

			articleList({ body: this.listQuery }).then(response => {
				const resData = response && response.data ? response.data : {}
				const result = resData.result || []
				this.list = result
				this.count = resData.totalSize || 0
				this.listLoading = false
			}).catch(() => {
				this.list = []
				this.count = 0
				this.listLoading = false
			})
		},
		getCategoriesList() {
			getCategory({ categoryName: '' }).then(response => {
				this.categoryList = (response && response.data) || []
			}).catch(() => {})
		},
		getTagsList() {
			getTagByName({ tagName: '' }).then(response => {
				this.tagList = (response && response.data) || []
			}).catch(() => {})
		},
		searchArticles() {
			this.listQuery.page = 1
			this.getList()
		},
		addArticle() {
			this.$router.push('/articles/add')
		},
		handleSizeChange(size) {
			this.listQuery.size = size
			this.getList()
		},
		handleCurrentChange(page) {
			this.listQuery.page = page
			this.getList()
		},
		deleteArticleById(id) {
			ElMessageBox.confirm('此操作将永久删除该文章, 是否继续?', '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'warning'
			}).then(() => {
				deleteArticle(id).then(() => {
					ElMessage.success('删除成功!')
					this.getList()
				}).catch(() => {
					ElMessage.error('删除失败')
				})
			}).catch(() => {
				ElMessage.info('已取消删除')
			})
		},
		publishArticle(article) {
			ElMessageBox.confirm('确定要发布这篇文章吗？', '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'warning'
			}).then(() => {
				const articleData = {
					articleId: article.articleId,
					title: article.title,
					content: article.content,
					description: article.description,
					imageUrl: article.imageUrl,
					categoryName: article.categoryName,
					tagNameList: article.tagList ? article.tagList.map(tag => tag.tagName) : [],
					artStatus: 'PUBLISH'
				}
				addArticle(articleData).then(response => {
					if (response.code === 200) {
						ElMessage.success('文章发布成功!')
						this.getList()
					} else {
						ElMessage.error('文章发布失败!')
					}
				}).catch(() => {
					ElMessage.error('文章发布失败!')
				})
			}).catch(() => {
				ElMessage.info('已取消发布')
			})
		},
		previewArticle(article) {
			const routeUrl = this.$router.resolve({ path: '/preview', query: { articleId: article.articleId } })
			window.open(routeUrl.href, '_blank')
		},
		handleAction(command, row) {
			if (command === 'publish') {
				this.publishArticle(row)
			} else if (command === 'delete') {
				this.deleteArticleById(row.articleId)
			}
		}
	}
}
</script>

<style lang="scss" scoped>
.card-header {
	display: flex;
	align-items: center;

	span {
		font-weight: 600;
		font-size: 16px;
	}
}

.filter-bar {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 0;
}

.pagination-container {
	display: flex;
	justify-content: flex-end;
	margin-top: 16px;
}

.article-cover {
	width: 100%;
	height: 50px;
	border-radius: 3px;
	object-fit: cover;
}

.article-cover-placeholder {
	width: 100%;
	height: 50px;
	border-radius: 3px;
	background: #409eff;
	color: #fff;
	font-size: 22px;
	font-weight: 600;
	display: flex;
	align-items: center;
	justify-content: center;
}

.action-buttons {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
	padding: 4px 0;
}

.action-buttons .el-button {
	margin: 0;
}

.tag-cell {
	display: inline-flex;
	align-items: center;
	flex-wrap: wrap;
}
</style>
