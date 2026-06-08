<template>
	<el-main>
		<el-card shadow="never">
			<template #header>
				<div class="card-header">
					<span>目录管理</span>
					<el-button type="primary" size="small" @click="showCategoryList">分类列表</el-button>
				</div>
			</template>

			<div class="tree-container" v-loading="treeLoading">
				<el-tree ref="treeRef" :data="treeData" node-key="id" default-expand-all :expand-on-click-node="false">
					<template #default="{ node, data }">
						<span class="custom-tree-node">
							<span>{{ node.label }}</span>
							<span class="tree-node-actions">
								<el-button size="small" type="primary" link @click.stop="handleAdd(data)">新增</el-button>
								<el-button v-if="!data.isLock && data.id !== 0" size="small" type="primary" link @click.stop="handleEdit(data)">编辑</el-button>
								<el-button v-if="!data.isLock && data.id !== 0" size="small" type="danger" link @click.stop="handleRemove(node, data)">删除</el-button>
							</span>
						</span>
					</template>
				</el-tree>
			</div>
		</el-card>

		<el-dialog v-model="dialogVisible" title="分类列表" width="700px" destroy-on-close>
			<el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%;" size="default">
				<el-table-column align="center" label="ID" width="60">
					<template #default="scope">
						{{ scope.row.categoryId }}
					</template>
				</el-table-column>
				<el-table-column align="center" label="分类名称" min-width="150">
					<template #default="scope">
						{{ scope.row.categoryName }}
					</template>
				</el-table-column>
				<el-table-column align="center" label="父分类ID" width="100">
					<template #default="scope">
						{{ scope.row.parentCategoryId }}
					</template>
				</el-table-column>
				<el-table-column align="center" label="创建时间" width="180">
					<template #default="scope">
						{{ scope.row.createTime }}
					</template>
				</el-table-column>
				<el-table-column align="center" label="更新时间" width="180">
					<template #default="scope">
						{{ scope.row.updateTime }}
					</template>
				</el-table-column>
			</el-table>
			<div class="pagination-container">
				<el-pagination background @size-change="handleSizeChange" @current-change="handleCurrentChange"
					:current-page="listQuery.page" :page-size="listQuery.size" :total="count"
					:page-sizes="[10, 20, 30]" layout="total, sizes, prev, pager, next, jumper" />
			</div>
		</el-dialog>
	</el-main>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getCategoryTree, addCategory, updateCategory, deleteCategory, categoryList } from '@/api/category'
import { ElMessage, ElMessageBox } from 'element-plus'

const treeRef = ref(null)
const treeData = ref([])
const treeLoading = ref(false)

const dialogVisible = ref(false)
const list = ref([])
const listLoading = ref(false)
const count = ref(0)
const listQuery = ref({ page: 1, size: 10 })

const validateInput = (input) => {
	if (!input || input.length < 1) {
		return '输入内容不能为空'
	}
	if (input.length > 10) {
		return '输入内容长度最大为10个字符'
	}
	if (!/^[\u4e00-\u9fa5a-zA-Z0-9]+$/.test(input)) {
		return '输入内容必须为字符'
	}
	return true
}

const fetchTree = async () => {
	treeLoading.value = true
	try {
		const res = await getCategoryTree()
		if (res && res.code === 200 && res.data) {
			treeData.value = [JSON.parse(JSON.stringify(res.data))]
		} else {
			treeData.value = []
		}
	} catch {
		treeData.value = []
	} finally {
		treeLoading.value = false
	}
}

const fetchList = async () => {
	listLoading.value = true
	try {
		const res = await categoryList({ body: listQuery.value })
		list.value = res.data.result
		count.value = res.data.totalSize
	} catch {
		// ignore
	} finally {
		listLoading.value = false
	}
}

const showCategoryList = () => {
	dialogVisible.value = true
	fetchList()
}

const handleSizeChange = (size) => {
	listQuery.value.size = size
	fetchList()
}

const handleCurrentChange = (page) => {
	listQuery.value.page = page
	fetchList()
}

const handleAdd = (data) => {
	ElMessageBox.prompt('请输入子节点名称', '提示', {
		inputValue: '',
		confirmButtonText: '确定',
		cancelButtonText: '取消',
		inputValidator: validateInput
	}).then(async ({ value }) => {
		if (!data.children) {
			data.children = []
		}
		try {
			const res = await addCategory({
				categoryName: value,
				parentCategoryId: data.id
			})
			if (res && res.code === 200 && res.data) {
				data.children.push({
					id: res.data.categoryId,
					label: res.data.categoryName,
					children: []
				})
				ElMessage.success(value + '目录新增成功！')
			}
		} catch {
			ElMessage.error('新增分类失败！')
		}
	}).catch(() => {
		ElMessage.info('取消输入')
	})
}

const handleRemove = (node, data) => {
	if (data.isLock) {
		ElMessage.error('该节点被锁定，不能删除！')
		return
	}
	if (!node.parent || !node.parent.parent) {
		ElMessage.error('根节点不能删除！')
		return
	}

	ElMessageBox.confirm('此操作将永久删除该分类及其所有子分类, 是否继续?', '提示', {
		confirmButtonText: '确定',
		cancelButtonText: '取消',
		type: 'warning'
	}).then(async () => {
		try {
			const res = await deleteCategory(data.id)
			if (res && res.code === 200) {
				const parent = node.parent
				const children = parent.data.children || parent.data
				const index = children.findIndex(d => d.id === data.id)
				if (index > -1) {
					children.splice(index, 1)
				}
				ElMessage.success(data.label + '分类删除成功！')
			}
		} catch {
			ElMessage.error('删除分类失败！')
		}
	}).catch(() => {
		ElMessage.info('已取消删除')
	})
}

const handleEdit = (data) => {
	ElMessageBox.prompt('请输入内容', '提示', {
		inputValue: data.label,
		confirmButtonText: '确定',
		cancelButtonText: '取消',
		inputValidator: validateInput
	}).then(async ({ value }) => {
		try {
			await updateCategory({
				categoryId: data.id,
				parentCategoryId: data.parentId,
				isLock: data.isLock ? false : data.isLock,
				categoryName: value
			})
			ElMessage.success('修改分类成功!')
			fetchTree()
		} catch {
			ElMessage.error('修改分类失败!')
		}
	}).catch(() => {
		ElMessage.info('取消输入')
	})
}

onMounted(() => {
	fetchTree()
})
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

.tree-container {
	padding: 10px 0;
}

:deep(.custom-tree-node) {
	flex: 1;
	display: flex;
	align-items: center;
	justify-content: space-between;
	font-size: 14px;
	padding-right: 8px;
}

:deep(.el-tree) {
	width: 40%;
	min-width: 300px;
}

.pagination-container {
	display: flex;
	justify-content: flex-end;
	margin-top: 16px;
}
</style>
