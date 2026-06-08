<template>
	<el-main>
		<el-card shadow="never">
			<template #header>
				<div class="card-header">
					<span>用户列表</span>
					<el-button type="primary" size="small" icon="el-icon-plus" @click="openModel(null)">新增</el-button>
				</div>
			</template>

			<el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 98%;" size="default">
				<el-table-column align="center" label="ID" width="60">
					<template #default="scope">
						{{ scope.row.id }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="头像" width="70">
					<template #default="scope">
						<el-avatar :size="36" :src="scope.row.avatar || undefined">
							{{ scope.row.nickname ? scope.row.nickname[0] : scope.row.userName[0] }}
						</el-avatar>
					</template>
				</el-table-column>

				<el-table-column align="center" label="用户名" min-width="120">
					<template #default="scope">
						{{ scope.row.userName }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="邮箱" min-width="150">
					<template #default="scope">
						{{ scope.row.email }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="手机号" width="120">
					<template #default="scope">
						{{ scope.row.phone }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="昵称" width="100">
					<template #default="scope">
						{{ scope.row.nickname }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="上次登录" width="160">
					<template #default="scope">
						{{ scope.row.lastLoginTime }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="创建时间" width="160">
					<template #default="scope">
						{{ scope.row.createTime }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="操作" width="180">
					<template #default="scope">
						<el-button type="primary" size="small" icon="el-icon-edit" @click="openModel(scope.row)">编辑</el-button>
						<el-button type="danger" v-show="scope.row.userName != 'admin'" size="small" icon="el-icon-delete" @click="deleteUserById(scope.row.id)">删除</el-button>
					</template>
				</el-table-column>
			</el-table>

			<el-pagination class="pagination-container" background @size-change="handleSizeChange"
				@current-change="handleCurrentChange" v-model:current-page="listQuery.page" v-model:page-size="listQuery.size"
				:total="count" :page-sizes="[10, 20, 30]" layout="total, sizes, prev, pager, next, jumper" />

			<el-dialog v-model="addOrupdateDialogVisible" width="30%">
				<template #header>
					<div ref="userTitle"></div>
				</template>
				<el-form label-width="80px" size="default" :model="userForm">
					<el-form-item label="用户名">
						<el-input v-model="userForm.userName" style="width:220px" />
					</el-form-item>
					<el-form-item label="密码">
						<el-input show-password v-model="userForm.passWord" style="width:220px" :placeholder="userForm.id ? '留空则不修改密码' : '请输入密码'" />
					</el-form-item>
					<el-form-item label="邮箱">
						<el-input v-model="userForm.email" style="width:220px" />
					</el-form-item>
					<el-form-item label="手机号">
						<el-input v-model="userForm.phone" style="width:220px" />
					</el-form-item>
					<el-form-item label="昵称">
						<el-input v-model="userForm.nickname" style="width:220px" />
					</el-form-item>
				</el-form>
				<template #footer>
					<el-button @click="addOrupdateDialogVisible = false">取 消</el-button>
					<el-button type="primary" @click="addOrEditUser">确 定</el-button>
				</template>
			</el-dialog>
		</el-card>
	</el-main>
</template>

<script>
import { userList, deleteUser, addUser, updateUser } from '@/api/user'
import { ElMessage, ElMessageBox } from 'element-plus'

export default {
	name: 'UserList',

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
			addOrupdateDialogVisible: false,
			userForm: {
				id: null,
				userName: '',
				email: '',
				phone: '',
				passWord: '',
				nickname: '',
				avatar: ''
			}
		}
	},

	methods: {
		getList() {
			this.listLoading = true
			var body = { page: this.listQuery.page, size: this.listQuery.size }
			userList({ body }).then(response => {
				const resData = response && response.data ? response.data : {}
				if (resData.result) {
					this.list = resData.result
					this.count = resData.totalSize || 0
				} else if (Array.isArray(resData)) {
					this.list = resData
					this.count = resData.length
				} else {
					this.list = []
					this.count = 0
				}
				this.listLoading = false
			}).catch(() => {
				this.list = []
				this.count = 0
				this.listLoading = false
			})
		},

		deleteUserById(id) {
			ElMessageBox.confirm('此操作将永久删除该用户, 是否继续?', '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'warning'
			}).then(() => {
				deleteUser(id).then(() => {
					ElMessage.success('删除成功!')
					this.getList()
				}).catch(() => {
					ElMessage.error('删除失败')
				})
			}).catch(() => {
				ElMessage.info('已取消删除')
			})
		},

		openModel(user) {
			if (user != null) {
				this.userForm = JSON.parse(JSON.stringify(user))
				this.userForm.passWord = ''
				this.$nextTick(() => {
					if (this.$refs.userTitle) {
						this.$refs.userTitle.innerHTML = '修改用户'
					}
				})
			} else {
				this.userForm = {
					id: null,
					userName: '',
					passWord: '',
					email: '',
					phone: '',
					nickname: '',
					avatar: ''
				}
				this.$nextTick(() => {
					if (this.$refs.userTitle) {
						this.$refs.userTitle.innerHTML = '添加用户'
					}
				})
			}
			this.addOrupdateDialogVisible = true
		},

		addOrEditUser() {
			const body = this.userForm
			if (body.id == null) {
				addUser(body).then(() => {
					ElMessage.success('添加用户成功!')
					this.addOrupdateDialogVisible = false
					this.getList()
				}).catch((err) => {
					ElMessage.error(err.message || '添加用户失败')
				})
			} else {
				updateUser(body).then(() => {
					ElMessage.success('修改用户成功!')
					this.addOrupdateDialogVisible = false
					this.getList()
				}).catch((err) => {
					ElMessage.error(err.message || '修改用户失败')
				})
			}
		},

		handleSizeChange(size) {
			this.listQuery.size = size
			this.getList()
		},

		handleCurrentChange(page) {
			this.listQuery.page = page
			this.getList()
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

	.el-button {
		margin-left: auto;
	}
}

.pagination-container {
	float: right;
	margin-top: 12px;
	margin-bottom: 12px;
}
</style>
