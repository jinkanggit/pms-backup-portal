<template>
	<div class="event-list-wrap">
		<el-table :data="eventList" style="width: 100%" height="100%" v-loading="loading" size="small">
			<el-table-column prop="eventTitle" label="事务标题" min-width="150" show-overflow-tooltip />
			<el-table-column prop="priority" label="优先级" width="80" align="center">
				<template #default="scope">
					<el-tag :type="priorityTagType(scope.row.priority)" size="small" effect="dark">
						{{ priorityLabel(scope.row.priority) }}
					</el-tag>
				</template>
			</el-table-column>
			<el-table-column prop="status" label="状态" width="90" align="center">
				<template #default="scope">
					<span :style="{ color: statusColor(scope.row.status) }">{{ statusLabel(scope.row.status) }}</span>
				</template>
			</el-table-column>
			<el-table-column prop="startTime" label="开始时间" width="180" align="center">
				<template #default="scope">
					{{ formatDateTime(scope.row.startTime) }}
				</template>
			</el-table-column>
			<el-table-column prop="category" label="分类" width="80" align="center">
				<template #default="scope">
					{{ categoryLabel(scope.row.category) }}
				</template>
			</el-table-column>
		</el-table>
	</div>
</template>

<script>
import { getEventList } from '@/api/event'

export default {
	title: "事务列表",
	icon: "el-icon-date",
	description: "按优先级排序的活跃事务",
	data() {
		return {
			eventList: [],
			loading: false
		}
	},
	created() {
		this.fetchData()
	},
	methods: {
		fetchData() {
			this.loading = true
			getEventList().then(response => {
				const priorityOrder = { 'URGENT': 1, 'HIGH': 2, 'MEDIUM': 3, 'LOW': 4 }
				const activeStatus = ['PENDING', 'IN_PROGRESS', 'OVERDUE']
				const result = (response && response.data && response.data.result) ? response.data.result : []
				this.eventList = result
					.filter(item => activeStatus.includes(item.status))
					.sort((a, b) => {
						const pa = priorityOrder[a.priority] || 99
						const pb = priorityOrder[b.priority] || 99
						if (pa !== pb) return pa - pb
						if (a.startTime && b.startTime) {
							return b.startTime.localeCompare(a.startTime)
						}
						return 0
					})
				this.loading = false
			}).catch(() => {
				this.loading = false
			})
		},
		refresh() {
			this.fetchData()
		},
		formatDateTime(date) {
			if (!date) return '-'
			return date.replace('T', ' ').substring(0, 19)
		},
		priorityLabel(val) {
			const map = { URGENT: '紧急', HIGH: '高', MEDIUM: '中', LOW: '低' }
			return map[val] || val
		},
		priorityTagType(val) {
			const map = { URGENT: 'danger', HIGH: 'danger', MEDIUM: 'warning', LOW: 'info' }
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
		}
	}
}
</script>

<style scoped>
.event-list-wrap {
	height: 100%;
}
</style>
