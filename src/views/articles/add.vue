<template>
	<el-main>
		<el-card shadow="never" v-loading="submitLoading" element-loading-text="拼命上传中">
			<template #header>
				<div class="card-header">
					<span>{{ isEdit ? '编辑文章' : '添加文章' }}</span>
					<div class="header-buttons">
						<el-button type="success" @click="publishArticle">发布</el-button>
						<el-button type="warning" @click="previewArticle">预览</el-button>
						<el-button type="warning" @click="saveArticle('DRAFT', false)">存为草稿</el-button>
						<div class="auto-save-prompt" v-html="autoSavePrompt"></div>
					</div>
				</div>
			</template>

			<el-collapse v-model="activeNames">
				<el-collapse-item title="文章基本信息" name="1">
					<el-form :model="article" :rules="rules" ref="ruleForm" label-width="100px">
						<el-form-item label="标题" prop="title">
							<el-input v-model="article.title" show-word-limit clearable placeholder="输入文章标题">
								<template #append>
									<el-button @click="generateByAi" :loading="aiLoading">AI生成</el-button>
								</template>
							</el-input>
						</el-form-item>
						<el-form-item label="摘要">
							<el-input v-model="article.description" show-word-limit maxlength="200" clearable placeholder="请输入摘要" />
						</el-form-item>
						<el-form-item label="类别" prop="categoryName">
							<el-tag type="success" v-show="article.categoryName" style="margin-right: 10px;" closable
								@close="removeCategory">
								{{ article.categoryName }}
							</el-tag>
							<el-popover placement="bottom-start" width="300" trigger="click" v-if="!article.categoryName">
								<el-autocomplete style="width: 100%" v-model="categoryName" :fetch-suggestions="findCategories"
									placeholder="请输入分类名搜索！" @select="handleFindCategories">
									<template #default="{ item }">
										<div>{{ item.categoryName }}</div>
									</template>
								</el-autocomplete>
								<div class="popover-container">
									<div class="category-item" v-for="item of categoryList" :key="item.id" @click="addCategory(item)">
										{{ item.categoryName }}
									</div>
								</div>
								<template #reference>
									<el-button type="success" plain size="small">添加分类</el-button>
								</template>
							</el-popover>
						</el-form-item>
						<el-form-item label="标签" prop="tagNameList">
							<el-tag v-for="(item, index) of article.tagNameList" :key="index" style="margin-right: 10px;" closable
								@close="removeTag(item)">
								{{ item }}
							</el-tag>
							<el-tooltip :content="article.tagNameList.length >= 3 ? '最多添加3个标签' : '添加标签'" placement="top">
								<el-button type="primary" plain size="small" :disabled="article.tagNameList.length >= 3">添加标签</el-button>
							</el-tooltip>
							<el-popover placement="bottom-start" width="300" trigger="click" v-if="article.tagNameList.length < 3">
								<div class="popover-title">标签</div>
								<el-autocomplete style="width: 100%" v-model="tagName" :fetch-suggestions="findTags"
									placeholder="输入标签名搜索" :trigger-on-focus="false" @keyup.enter="saveTag"
									@select="handleFindTag">
									<template #default="{ item }">
										<div>{{ item.tagName }}</div>
									</template>
								</el-autocomplete>
								<div class="popover-container" style="padding-top: 5px;">
									<el-tag v-for="(item, index) of tagList" :key="index" :class="tagClass(item)"
										@click="addTag(item)" style="cursor: pointer; margin: 2px;">
										{{ item.tagName }}
									</el-tag>
								</div>
								<template #reference>
									<span></span>
								</template>
							</el-popover>
							<span class="tag-limit-tip">最多3个标签</span>
						</el-form-item>
						<el-form-item label="发布形式">
							<el-radio-group v-model="article.artStatus" size="small">
								<el-radio-button label="PUBLISH">全部可见</el-radio-button>
								<el-radio-button label="ONLYME">仅我可见</el-radio-button>
								<el-radio-button label="DRAFT">草稿</el-radio-button>
							</el-radio-group>
						</el-form-item>
						<el-form-item label="封面图片">
							<el-upload action="" :http-request="importCoverFile" :before-upload="coverUploadBefore"
								:on-remove="deleteCoverImg" :file-list="coverFileList" :limit="1" :on-exceed="coverHandleExceed"
								list-type="picture">
								<el-button size="small" type="primary">点击上传</el-button>
								<template #tip>
									<div class="el-upload__tip">只能上传jpg/png文件，且不超过10mb</div>
								</template>
							</el-upload>
						</el-form-item>
						<el-form-item label="有道云笔记">
							<el-checkbox v-model="article.sendToYoudao" @change="handleYoudaoChange">发送至有道云笔记</el-checkbox>
							<el-input v-if="article.sendToYoudao" v-model="article.youdaoEmail" placeholder="请输入接收邮箱"
								style="margin-top: 10px;" />
						</el-form-item>
					</el-form>
				</el-collapse-item>
			</el-collapse>

			<div class="editor-section">
				<scEditor v-model="article.content" placeholder="请写下你的奇思妙想..." :height="600" :articleId="article.articleId" />
			</div>
		</el-card>
	</el-main>
</template>

<script>
import { addArticle, getArticleById, uploadCover, deleteCover, generateArticleByAi } from '@/api/article'
import { getCategory } from '@/api/category'
import { getTagByName } from '@/api/tag'
import { ElMessage } from 'element-plus'
import scEditor from '@/components/scEditor'

export default {
	name: 'articleAdd',
	components: {
		scEditor
	},
	created() {
		const articleId = this.$route.params.articleId
		if (articleId && !isNaN(Number(articleId))) {
			this.isEdit = true
			getArticleById(articleId).then((res) => {
				if (res && res.data) {
					Object.assign(this.article, res.data)

					if (this.article.sendToYoudao === undefined || this.article.sendToYoudao === null) {
						this.article.sendToYoudao = false
					}
					if (this.article.youdaoEmail === undefined || this.article.youdaoEmail === null) {
						this.article.youdaoEmail = 'save@ynote.youdao.com'
					}

					let imageUrl = res.data.imageUrl
					if (imageUrl) {
						this.coverFileList = [{
							name: imageUrl.substring(imageUrl.lastIndexOf('/') + 1),
							url: imageUrl + '?imageMogr2/thumbnail/360x360/format/webp/quality/100'
						}]
					}
				}
			}).catch(() => {})
		}

		this.getCategoriesList()
		this.getTagsList()
	},
	data() {
		return {
			isEdit: false,
			autoSavePrompt: '',
			submitLoading: false,
			categoryList: [],
			categoryName: '',
			tagName: '',
			tagList: [],
			coverFileList: [],
			activeNames: ['1'],
			timer: null,
			aiLoading: false,
			article: {
				articleId: '',
				title: '',
				categoryId: '',
				content: '',
				objectAddress: [],
				categoryName: '',
				tagNameList: [],
				description: '',
				artStatus: 'PUBLISH',
				imageUrl: '',
				sendToYoudao: true,
				youdaoEmail: 'save@ynote.youdao.com'
			},
			rules: {
				title: [
					{ required: true, message: '请输入标题', trigger: 'blur' },
					{ min: 2, max: 80, message: '长度在 2 到 80 个字符', trigger: 'blur' }
				],
				categoryName: [
					{ required: false, message: '请选择分类目录', trigger: ['blur', 'change'] }
				],
				tagNameList: [
					{ required: false, message: '请选择标签', trigger: ['blur', 'change'] }
				]
			}
		}
	},
	computed: {
		tagClass() {
			return (item) => {
				const index = this.article.tagNameList.indexOf(item.tagName)
				return index !== -1 ? 'tag-item-select' : 'tag-item'
			}
		}
	},
	mounted() {
		this.timer = setInterval(() => {
			this.autoSave(true)
		}, this.$CONFIG.AUTO_SAVE_INTERVAL || 300000)
	},
	beforeUnmount() {
		if (this.timer) {
			clearInterval(this.timer)
			this.timer = null
		}
	},
	watch: {
		'article.categoryName'(newVal) {
			if (newVal) {
				this.$refs.ruleForm.clearValidate('categoryName')
			}
		},
		'article.tagNameList'(newVal) {
			if (newVal) {
				this.$refs.ruleForm.clearValidate('tagNameList')
			}
		}
	},
	methods: {
		coverHandleExceed() {
			ElMessage.error('已经有一个上传图片，不能再上传！')
		},
		deleteCoverImg(file) {
			if (!file) return
			const coverimg = this.article.imageUrl
			let fd = new FormData()
			fd.append('filePath', coverimg)
			deleteCover(fd).then(res => {
				if (res && res.code === 200) {
					ElMessage.success('图片删除成功！')
				} else {
					ElMessage.error('图片删除失败！')
				}
			}).catch(() => {})
			this.article.imageUrl = ''
		},
		previewArticle() {
			// 已有文章ID，直接传ID预览
			if (this.article.articleId) {
				const url = this.$router.resolve({ path: '/preview', query: { articleId: this.article.articleId } }).href
				window.open(url, '_blank')
				return
			}
			// 新建文章未保存，先存草稿获取ID再预览
			if (!this.article.content || this.article.content.trim() === '') {
				ElMessage.warning('请先输入文章内容再预览')
				return
			}
			this.saveArticle('DRAFT', false)
			// 等待保存完成后跳转（saveArticle是异步的，用setTimeout等待）
			setTimeout(() => {
				if (this.article.articleId) {
					const url = this.$router.resolve({ path: '/preview', query: { articleId: this.article.articleId } }).href
					window.open(url, '_blank')
				}
			}, 1500)
		},
		getCategoriesList() {
			getCategory({ categoryName: '' }).then(response => {
				this.categoryList = (response && response.data) || []
			}).catch(() => {})
		},
		removeCategory() {
			this.article.categoryName = null
		},
		handleYoudaoChange(val) {
			this.article.sendToYoudao = val
		},
		generateByAi() {
			if (!this.article.title || this.article.title.trim() === '') {
				ElMessage.warning('请输入标题后再点击AI生成')
				return
			}

			this.aiLoading = true
			const timeout = setTimeout(() => {
				this.aiLoading = false
				ElMessage.error('AI生成超时，请稍后重试')
			}, 30000)

			generateArticleByAi({ title: this.article.title }).then(res => {
				clearTimeout(timeout)
				this.aiLoading = false
				if (res && res.code === 200 && res.data) {
					const aiData = res.data
					if (aiData.content) {
						this.article.content = aiData.content
					}
					if (aiData.description) {
						this.article.description = aiData.description
					}
					if (aiData.categoryName) {
						this.article.categoryName = aiData.categoryName
					}
					if (aiData.tagList && aiData.tagList.length > 0) {
						this.article.tagNameList = aiData.tagList
					}
					ElMessage.success('AI生成成功')
				} else {
					ElMessage.error('AI生成失败：' + (res && res.msg ? res.msg : '未知错误'))
				}
			}).catch(err => {
				clearTimeout(timeout)
				this.aiLoading = false
				const errorMsg = err && err.message ? err.message : '网络异常'
				ElMessage.error('AI生成失败：' + errorMsg)
			})
		},
		findCategories(categoryName, cb) {
			getCategory({ categoryName }).then(response => {
				cb((response && response.data) || [])
			}).catch(() => {
				cb([])
			})
		},
		addCategory(item) {
			this.article.categoryName = item.categoryName
		},
		handleFindCategories(item) {
			this.addCategory({ categoryName: item.categoryName })
		},
		getTagsList() {
			getTagByName({ tagName: '' }).then(response => {
				this.tagList = (response && response.data) || []
			}).catch(() => {})
		},
		findTags(tagName, cb) {
			getTagByName({ tagName }).then(response => {
				cb((response && response.data) || [])
			}).catch(() => {
				cb([])
			})
		},
		handleFindTag(item) {
			this.addTag({ tagName: item.tagName })
		},
		validateString(str) {
			let pattern = /^[\u4e00-\u9fa5a-zA-Z0-9]+$/
			return pattern.test(str)
		},
		saveTag() {
			if (this.tagName.trim() !== '') {
				if (!this.validateString(this.tagName)) {
					ElMessage.error('只能包含字符、数字和汉字，请重新输入')
					return
				}
				this.addTag({ tagName: this.tagName })
				this.tagName = ''
			}
		},
		addTag(item) {
			if (this.article.tagNameList.indexOf(item.tagName) === -1) {
				this.article.tagNameList.push(item.tagName)
			}
		},
		removeTag(item) {
			const index = this.article.tagNameList.indexOf(item)
			this.article.tagNameList.splice(index, 1)
		},
		coverUploadBefore(file) {
			const isJPGORPNG = file.type === 'image/jpeg' || file.type === 'image/png'
			const isLt10M = file.size / 1024 / 1024 < 10
			if (!isJPGORPNG) {
				ElMessage.error('上传图片只能是 JPG 或 PNG 格式!')
			}
			if (!isLt10M) {
				ElMessage.error('上传图片大小不能超过 10MB!')
			}
			return isJPGORPNG && isLt10M
		},
		importCoverFile(param) {
			let fd = new FormData()
			fd.append('file', param.file)
			if (this.article.articleId) {
				fd.append('articleId', this.article.articleId)
			}
			uploadCover(fd).then(res => {
				if (res && res.data && res.code === 200) {
					ElMessage.success('上传成功!')
				}
				this.article.imageUrl = (res && res.data) || ''
			}).catch(() => {
				ElMessage.error('封面上传失败!')
			})
		},
		publishArticle() {
			if (this.timer) {
				clearInterval(this.timer)
				this.timer = null
			}

			if (this.article.artStatus === 'DRAFT') {
				this.article.artStatus = 'PUBLISH'
			}

			if (!this.article.content || this.article.content.trim() === '') {
				ElMessage.error('文章内容不能为空')
				return false
			}

			this.$refs['ruleForm'].validate((valid) => {
				if (valid) {
					this.submitLoading = true
					addArticle(this.article).then(res => {
						if (res.code === 200) {
							ElMessage.success('文章发表成功!')
							this.$router.push('/articles/list')
						} else {
							ElMessage.error('文章发表失败!')
						}
						this.submitLoading = false
					}).catch(() => {
						ElMessage.error('文章发表失败!')
						this.submitLoading = false
					})
				} else {
					if (!this.activeNames.includes('1')) {
						this.activeNames.push('1')
					}
					return false
				}
			})
		},
		autoSave(isAuto) {
			this.saveArticle(this.article.articleId ? this.article.articleId : 'DRAFT', isAuto)
		},
		saveArticle(articleStatus, isAuto) {
			if (!this.article.content || this.article.content.trim() === '') {
				if (!isAuto) {
					ElMessage.error('文章内容不能为空')
				}
				return false
			}

			if (isAuto) {
				this.autoSavePrompt = '自动保存中...'
			} else {
				this.submitLoading = true
			}
			this.article.artStatus = articleStatus

			addArticle(this.article).then(res => {
				if (res.code === 200) {
					if (isAuto) {
						if (res.data) {
							this.article.articleId = res.data.articleId || res.data.id
						}
						let formattedDate = new Date().toLocaleTimeString()
						this.autoSavePrompt = '文章已于 ' + formattedDate + ' 自动保存成功'
					} else {
						this.submitLoading = false
						ElMessage.success('保存草稿成功！请前往草稿目录下查看。')
						this.$router.push('/articles/list')
					}
				} else {
					if (isAuto) {
						this.autoSavePrompt = '自动保存失败，请手动保存并联系管理员！'
						if (this.timer) {
							clearInterval(this.timer)
							this.timer = null
						}
					} else {
						this.submitLoading = false
						ElMessage.error('草稿保存失败!')
					}
				}
			}).catch(() => {
				this.submitLoading = false
				this.autoSavePrompt = '自动保存失败，请手动保存并联系管理员！'
				if (this.timer) {
					clearInterval(this.timer)
					this.timer = null
				}
			})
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

	.header-buttons {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.auto-save-prompt {
		font-size: 12px;
		color: var(--el-color-primary);
		margin-left: 10px;
	}
}

.popover-title {
	margin-bottom: 1rem;
	text-align: center;
}

.popover-container {
	max-height: 200px;
	overflow-y: auto;
}

.category-item {
	cursor: pointer;
	padding: 0.6rem 0.5rem;

	&:hover {
		background-color: #f0f9eb;
		color: #67c23a;
	}
}

.tag-item-select {
	background-color: var(--el-color-primary-light-9);
	border-color: var(--el-color-primary);
}

.tag-limit-tip {
	font-size: 12px;
	color: #909399;
	margin-left: 8px;
}

.editor-section {
	margin-top: 15px;
}

:deep(.el-collapse) {
	border: none;
}

:deep(.el-collapse-item__header) {
	border-bottom: none;
}

:deep(.el-collapse-item__wrap) {
	border-bottom: none;
}
</style>
