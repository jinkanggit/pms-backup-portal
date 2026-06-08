<template>
	<el-main>
		<el-card shadow="never">
			<template #header>
				<div class="card-header">
					<span>标签列表</span>
					<el-button type="primary" size="default" icon="el-icon-plus" @click="addTag(null)">新增标签</el-button>
				</div>
			</template>

			<el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%;" size="default">
				<el-table-column align="center" label="ID" width="60">
					<template #default="scope">
						{{ scope.row.id }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="标签名称" min-width="150">
					<template #default="scope">
						{{ scope.row.tagName }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="创建时间" width="180">
					<template #default="scope">
						<el-icon style="margin-right: 5px;"><el-icon-time /></el-icon>
						{{ scope.row.createTime }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="更新时间" width="180">
					<template #default="scope">
						<el-icon style="margin-right: 5px;"><el-icon-time /></el-icon>
						{{ scope.row.updateTime }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="操作" width="180">
					<template #default="scope">
						<el-button type="primary" size="small" icon="el-icon-edit" @click="addTag(scope.row)">编辑</el-button>
						<el-button type="danger" size="small" icon="el-icon-delete" @click="deleteTagById(scope.row.id)">删除</el-button>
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
import { tagList, addTag, updateTag, deleteTag } from '@/api/tag'
import { ElMessage, ElMessageBox } from 'element-plus'

export default {
	name: 'TagList',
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
			tagForm: {
				id: null,
				tagName: ''
			}
		}
	},
	methods: {
		getList() {
			this.listLoading = true
			tagList({ body: this.listQuery }).then(response => {
				this.list = response.data.result
				this.count = response.data.totalSize
				this.listLoading = false
			}).catch(() => {
				this.listLoading = false
			})
		},
		addTag(value) {
			ElMessageBox.prompt('请输入标签名称', '提示', {
				inputValue: value ? value.tagName : '',
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				inputPattern: /^[\u4e00-\u9fa5a-zA-Z0-9]+$/,
				inputErrorMessage: '输入内容必须为字符',
				inputValidator: (input) => {
					if (!input || input.length < 1) {
						return '输入内容不能为空'
					}
					if (input.length > 10) {
						return '输入内容长度最大为10个字符'
					}
					return true
				}
			}).then(({ value }) => {
				this.tagForm.tagName = value
				if (this.tagForm.id == null) {
					addTag(this.tagForm).then(() => {
						ElMessage.success('添加标签成功!')
						this.getList()
					}).catch(() => {
						ElMessage.error('添加标签失败!')
					})
				} else {
					updateTag(this.tagForm).then(() => {
						ElMessage.success('修改标签成功!')
						this.getList()
					}).catch(() => {
						ElMessage.error('修改标签失败!')
					})
				}
			}).catch(() => {
				ElMessage.info('取消输入')
			})
		},
		deleteTagById(id) {
			ElMessageBox.confirm('此操作将永久删除该标签, 是否继续?', '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'warning'
			}).then(() => {
				deleteTag(id).then(() => {
					ElMessage.success('删除成功!')
					this.getList()
				}).catch(() => {
					ElMessage.error('删除失败!')
				})
			}).catch(() => {
				ElMessage.info('已取消删除')
			})
		},
		handleCurrentChange(page) {
			this.listQuery.page = page
			this.getList()
		},
		handleSizeChange(size) {
			this.listQuery.size = size
			this.getList()
		}
	}
}
</script>

<style lang="scss" scoped>
.card-header {
	display: flex;
	align-items: center;
	justify-content: space-between;

	span {
		font-weight: 600;
		font-size: 16px;
	}
}

.pagination-container {
	display: flex;
	justify-content: flex-end;
	margin-top: 16px;
}
</style>
