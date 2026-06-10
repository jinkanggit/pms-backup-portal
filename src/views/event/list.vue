<template>
	<el-main>
		<el-card shadow="never">
			<template #header>
				<div class="card-header">
					<span>个人事务管理</span>
					<div class="card-header-actions">
						<el-button type="primary" size="small" @click="$router.push({ name: 'eventAdd' })">
							<el-icon><Plus /></el-icon>新建事务
						</el-button>
						<el-button size="small" @click="$router.push({ name: 'eventCalendar' })">
							<el-icon><Calendar /></el-icon>日历视图
						</el-button>
					</div>
				</div>
			</template>

			<el-form :inline="true" :model="listQuery" class="filter-form">
				<el-form-item>
					<el-select v-model="listQuery.category" placeholder="分类" clearable size="small" style="width: 100px">
						<el-option v-for="item in categoryOptions" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-select v-model="listQuery.priority" placeholder="优先级" clearable size="small" style="width: 100px">
						<el-option v-for="item in priorityOptions" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-select v-model="listQuery.status" placeholder="状态" clearable size="small" style="width: 100px">
						<el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-date-picker
						v-model="dateRange"
						type="daterange"
						range-separator="~"
						start-placeholder="开始"
						end-placeholder="结束"
						value-format="YYYY-MM-DD HH:mm:ss"
						size="small"
						style="width: 220px"
					/>
				</el-form-item>
				<el-form-item>
					<el-input v-model="listQuery.keyword" placeholder="关键词" clearable size="small" style="width: 140px" />
				</el-form-item>
				<el-form-item>
					<el-button type="primary" size="small" @click="handleSearch">搜索</el-button>
					<el-button size="small" @click="handleReset">重置</el-button>
				</el-form-item>
			</el-form>

			<div class="stat-cards">
				<div class="stat-card pending" @click="handleStatusFilter('PENDING')" :class="{ active: listQuery.status === 'PENDING' }">
					<div class="stat-num">{{ statistics.pending }}</div>
					<div class="stat-label">待处理</div>
				</div>
				<div class="stat-card in-progress" @click="handleStatusFilter('IN_PROGRESS')" :class="{ active: listQuery.status === 'IN_PROGRESS' }">
					<div class="stat-num">{{ statistics.inProgress }}</div>
					<div class="stat-label">进行中</div>
				</div>
				<div class="stat-card completed" @click="handleStatusFilter('COMPLETED')" :class="{ active: listQuery.status === 'COMPLETED' }">
					<div class="stat-num">{{ statistics.completed }}</div>
					<div class="stat-label">已完成</div>
				</div>
				<div class="stat-card overdue" @click="handleStatusFilter('OVERDUE')" :class="{ active: listQuery.status === 'OVERDUE' }">
					<div class="stat-num">{{ statistics.overdue }}</div>
					<div class="stat-label">已逾期</div>
				</div>
			</div>

			<div v-if="listQuery.status" class="filter-tip">
				当前筛选：{{ currentStatusLabel }}
				<el-button type="primary" link size="small" @click="clearStatusFilter">清除筛选</el-button>
			</div>

			<div v-if="selectedEvents.length > 0" class="batch-toolbar">
				<span>已选择 {{ selectedEvents.length }} 项</span>
				<el-button type="success" size="small" @click="handleBatchComplete">批量完成</el-button>
				<el-button type="danger" size="small" @click="handleBatchDelete">批量删除</el-button>
				<el-button size="small" @click="handleClearSelection">取消选择</el-button>
			</div>

			<el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%; margin-top: 8px;" size="default" @selection-change="handleSelectionChange">
				<el-table-column type="selection" width="40" :selectable="checkSelectable" />

				<el-table-column align="center" label="颜色" width="50">
					<template #default="scope">
						<div class="color-indicator" :style="{ backgroundColor: scope.row.eventColor || getDefaultColor(scope.row.priority) }"></div>
					</template>
				</el-table-column>

				<el-table-column align="center" label="ID" width="50">
					<template #default="scope">
						{{ scope.row.eventId }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="优先级" width="80">
					<template #default="scope">
						<el-tag :type="priorityTagType(scope.row.priority)" size="small" effect="dark">
							{{ priorityLabel(scope.row.priority) }}
						</el-tag>
					</template>
				</el-table-column>

				<el-table-column align="center" label="状态" width="80">
					<template #default="scope">
						<span :style="{ color: statusColor(scope.row.status) }">{{ statusLabel(scope.row.status) }}</span>
					</template>
				</el-table-column>

				<el-table-column label="事务标题" min-width="160" show-overflow-tooltip>
					<template #default="scope">
						<span :style="{ textDecoration: scope.row.status === 'COMPLETED' ? 'line-through' : 'none', color: scope.row.status === 'COMPLETED' ? '#909399' : '#303133' }">
							{{ scope.row.eventTitle }}
						</span>
					</template>
				</el-table-column>

				<el-table-column align="center" label="分类" width="80">
					<template #default="scope">
						{{ categoryLabel(scope.row.category) }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="开始时间" width="170">
					<template #default="scope">
						<el-icon style="margin-right: 3px;"><el-icon-time /></el-icon>
						{{ scope.row.startTime }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="结束时间" width="170">
					<template #default="scope">
						<el-icon style="margin-right: 3px;"><el-icon-time /></el-icon>
						{{ scope.row.endTime }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="全天" width="60">
					<template #default="scope">
						{{ scope.row.allDay ? '是' : '否' }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="提醒方式" width="90">
					<template #default="scope">
						{{ reminderLabel(scope.row.reminderType) }}
					</template>
				</el-table-column>

				<el-table-column align="center" label="操作" width="270" fixed="right">
					<template #default="scope">
						<el-button type="success" size="small" @click="handleComplete(scope.row)" :disabled="scope.row.status === 'COMPLETED'">完成</el-button>
						<el-button type="primary" size="small" @click="$router.push({ name: 'eventAdd', params: { eventId: scope.row.eventId } })">编辑</el-button>
						<el-button type="danger" size="small" @click="handleDelete(scope.row.eventId)">删除</el-button>
					</template>
				</el-table-column>
			</el-table>

			<div class="pagination-container">
				<el-pagination background @size-change="handleSizeChange" @current-change="handleCurrentChange"
					v-model:current-page="listQuery.page" v-model:page-size="listQuery.size" :total="count"
					:page-sizes="[10, 20, 30, 50]" layout="total, sizes, prev, pager, next, jumper" />
			</div>
		</el-card>
	</el-main>
</template>

<script>
import { eventList, deleteEvent, completeEvent, getEventStatistics } from '@/api/event'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Calendar } from '@element-plus/icons-vue'

export default {
	name: 'EventList',

	components: {
		Plus,
		Calendar
	},

	created() {
		this.getList()
		this.getStatistics()
	},

	data() {
		return {
			list: [],
			listLoading: true,
			count: 0,
			selectedEvents: [],
			dateRange: null,
			listQuery: {
				page: 1,
				size: 10,
				category: null,
				priority: null,
				status: null,
				startDate: null,
				endDate: null,
				keyword: '',
				allDay: null
			},
			statistics: {
				pending: 0,
				inProgress: 0,
				completed: 0,
				overdue: 0
			},
			categoryOptions: [
				{ label: '工作', value: 'WORK' },
				{ label: '个人', value: 'PERSONAL' },
				{ label: '健康', value: 'HEALTH' },
				{ label: '学习', value: 'STUDY' },
				{ label: '财务', value: 'FINANCE' },
				{ label: '购物', value: 'SHOPPING' },
				{ label: '旅行', value: 'TRAVEL' },
				{ label: '家庭', value: 'FAMILY' },
				{ label: '社交', value: 'SOCIAL' },
				{ label: '其他', value: 'OTHER' }
			],
			priorityOptions: [
				{ label: '紧急', value: 'URGENT' },
				{ label: '高', value: 'HIGH' },
				{ label: '中', value: 'MEDIUM' },
				{ label: '低', value: 'LOW' }
			],
			statusOptions: [
				{ label: '待处理', value: 'PENDING' },
				{ label: '进行中', value: 'IN_PROGRESS' },
				{ label: '已完成', value: 'COMPLETED' },
				{ label: '已取消', value: 'CANCELLED' },
				{ label: '已逾期', value: 'OVERDUE' }
			]
		}
	},

	computed: {
		currentStatusLabel() {
			const labels = {
				'PENDING': '待处理',
				'IN_PROGRESS': '进行中',
				'COMPLETED': '已完成',
				'OVERDUE': '已逾期'
			}
			return labels[this.listQuery.status] || ''
		}
	},

	methods: {
		getList() {
			this.listLoading = true
			if (this.dateRange && this.dateRange.length === 2) {
				this.listQuery.startDate = this.dateRange[0]
				this.listQuery.endDate = this.dateRange[1]
			} else {
				this.listQuery.startDate = null
				this.listQuery.endDate = null
			}
			eventList({ body: this.listQuery }).then(response => {
				this.list = response.data.result
				this.count = response.data.totalSize
				this.listLoading = false
			}).catch(() => {
				this.listLoading = false
			})
		},

		getStatistics() {
			getEventStatistics().then(response => {
				this.statistics = response.data
			}).catch(() => {})
		},

		handleSelectionChange(selection) {
			this.selectedEvents = selection
		},

		checkSelectable(row) {
			return row.status !== 'COMPLETED' && row.status !== 'CANCELLED'
		},

		handleClearSelection() {
			this.selectedEvents = []
		},

		handleBatchComplete() {
			ElMessageBox.confirm(`确定要完成选中的 ${this.selectedEvents.length} 项事务吗?`, '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'success'
			}).then(() => {
				const promises = this.selectedEvents.map(event => completeEvent(event.eventId))
				Promise.all(promises).then(() => {
					ElMessage.success(`成功完成 ${this.selectedEvents.length} 项事务!`)
					this.selectedEvents = []
					this.getList()
					this.getStatistics()
				}).catch(() => {
					ElMessage.error('批量操作失败')
				})
			}).catch(() => {
				ElMessage.info('已取消批量完成')
			})
		},

		handleBatchDelete() {
			ElMessageBox.confirm(`确定要删除选中的 ${this.selectedEvents.length} 项事务吗? 此操作不可恢复!`, '警告', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'warning'
			}).then(() => {
				const promises = this.selectedEvents.map(event => deleteEvent(event.eventId))
				Promise.all(promises).then(() => {
					ElMessage.success(`成功删除 ${this.selectedEvents.length} 项事务!`)
					this.selectedEvents = []
					this.getList()
					this.getStatistics()
				}).catch(() => {
					ElMessage.error('批量操作失败')
				})
			}).catch(() => {
				ElMessage.info('已取消批量删除')
			})
		},

		handleSearch() {
			this.listQuery.page = 1
			this.getList()
		},

		handleReset() {
			this.listQuery.category = null
			this.listQuery.priority = null
			this.listQuery.status = null
			this.listQuery.keyword = ''
			this.listQuery.allDay = null
			this.dateRange = null
			this.listQuery.page = 1
			this.getList()
		},

		handleStatusFilter(status) {
			this.listQuery.status = status
			this.listQuery.page = 1
			this.getList()
		},

		clearStatusFilter() {
			this.listQuery.status = null
			this.listQuery.page = 1
			this.getList()
		},

		handleSizeChange(size) {
			this.listQuery.size = size
			this.getList()
		},

		handleCurrentChange(page) {
			this.listQuery.page = page
			this.getList()
		},

		handleDelete(id) {
			ElMessageBox.confirm('确定要删除该事务吗?', '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'warning'
			}).then(() => {
				deleteEvent(id).then(() => {
					ElMessage.success('删除成功!')
					this.getList()
					this.getStatistics()
				})
			}).catch(() => {
				ElMessage.info('已取消删除')
			})
		},

		handleComplete(row) {
			ElMessageBox.confirm('确定将该事务标记为完成吗?', '提示', {
				confirmButtonText: '确定',
				cancelButtonText: '取消',
				type: 'success'
			}).then(() => {
				completeEvent(row.eventId).then(() => {
					ElMessage.success('事务已标记为完成!')
					this.getList()
					this.getStatistics()
				})
			}).catch(() => {})
		},

		priorityLabel(val) {
			const map = { URGENT: '紧急', HIGH: '高', MEDIUM: '中', LOW: '低' }
			return map[val] || val
		},

		priorityTagType(val) {
			const map = { URGENT: 'danger', HIGH: 'warning', MEDIUM: 'info', LOW: '' }
			return map[val] || 'info'
		},

		statusLabel(val) {
			const map = { PENDING: '待处理', IN_PROGRESS: '进行中', COMPLETED: '已完成', CANCELLED: '已取消', OVERDUE: '已逾期' }
			return map[val] || val
		},

		statusColor(val) {
			const map = { PENDING: '#E6A23C', IN_PROGRESS: '#409EFF', COMPLETED: '#67C23A', CANCELLED: '#909399', OVERDUE: '#F56C6C' }
			return map[val] || '#606266'
		},

		categoryLabel(val) {
			const map = { WORK: '工作', PERSONAL: '个人', HEALTH: '健康', STUDY: '学习', FINANCE: '财务', SHOPPING: '购物', TRAVEL: '旅行', FAMILY: '家庭', SOCIAL: '社交', OTHER: '其他' }
			return map[val] || val
		},

		getDefaultColor(priority) {
			const colors = {
				'URGENT': '#F56C6C',
				'HIGH': '#E6A23C',
				'MEDIUM': '#409EFF',
				'LOW': '#67C23A'
			}
			return colors[priority] || '#409EFF'
		},

		reminderLabel(val) {
			const map = { NONE: '无', SMS: '短信', EMAIL: '邮件', APP_PUSH: '应用推送' }
			return map[val] || val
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

	.card-header-actions {
		margin-left: auto;
		display: flex;
		gap: 8px;
	}
}

.filter-form {
	:deep(.el-form-item) {
		margin-right: 6px;
		margin-bottom: 4px;
	}

	:deep(.el-form-item:last-child) {
		margin-right: 0;
	}
}

.stat-cards {
	display: flex;
	gap: 12px;
	margin: 10px 0 6px;
}

.stat-card {
	flex: 1;
	text-align: center;
	padding: 10px 8px;
	border-radius: 6px;
	color: #fff;
	cursor: pointer;
	transition: opacity 0.3s, transform 0.3s;

	&:hover {
		opacity: 0.85;
		transform: translateY(-2px);
	}

	&.active {
		box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.8);
		transform: translateY(-2px);
	}

	&.pending { background: #E6A23C; }
	&.in-progress { background: #409EFF; }
	&.completed { background: #67C23A; }
	&.overdue { background: #F56C6C; }
}

.stat-num {
	font-size: 24px;
	font-weight: 700;
}

.stat-label {
	font-size: 12px;
	margin-top: 2px;
	opacity: 0.9;
}

.filter-tip {
	text-align: center;
	padding: 8px;
	background: #f5f7fa;
	border-radius: 4px;
	margin-bottom: 10px;
	color: #606266;
	font-size: 14px;
}

.batch-toolbar {
	padding: 10px;
	background: #ecf5ff;
	border-radius: 4px;
	margin-bottom: 10px;
	display: flex;
	align-items: center;
	gap: 12px;

	span {
		font-size: 14px;
		color: #409EFF;
		font-weight: 600;
		margin-right: auto;
	}
}

.pagination-container {
	display: flex;
	justify-content: flex-end;
	margin-top: 16px;
}

.color-indicator {
	width: 24px;
	height: 24px;
	border-radius: 4px;
	margin: 0 auto;
	box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
	transition: transform 0.2s;

	&:hover {
		transform: scale(1.1);
	}
}
</style>
