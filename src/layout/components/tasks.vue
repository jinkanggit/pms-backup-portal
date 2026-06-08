<template>
	<el-drawer v-model="drawer" title="任务中心" :size="400" direction="rtl" destroy-on-close>
		<div class="task-center">
			<div v-loading="loading">
				<template v-if="list.length > 0">
					<div v-for="item in list" :key="item.id" class="task-item">
						<div class="task-header">
							<el-tag :type="getModuleTagType(item.module)" size="small">{{ item.module }}</el-tag>
							<span class="task-time">{{ formatRelativeTime(item.executeTime) }}</span>
						</div>
						<div class="task-name">{{ item.taskName }}</div>
						<div class="task-footer">
							<el-icon :color="item.status === 'SUCCESS' ? '#67C23A' : '#F56C6C'">
								<component :is="item.status === 'SUCCESS' ? 'ElIconCircleCheck' : 'ElIconCircleClose'" />
							</el-icon>
							<span class="task-summary">{{ item.resultSummary || (item.status === 'FAILED' ? '执行失败' : '执行成功') }}</span>
						</div>
					</div>
				</template>
				<el-empty v-else description="暂无任务记录" />
			</div>
			<div class="task-footer-link">
				<el-button type="primary" link @click="goToTaskCenter">查看全部</el-button>
			</div>
		</div>
	</el-drawer>
</template>

<script>
	import { getTaskLogList } from '@/api/taskExecutionLog'

	export default {
		data() {
			return {
				drawer: false,
				loading: false,
				list: []
			}
		},
		methods: {
			open() {
				this.drawer = true
				this.fetchList()
			},
			fetchList() {
				this.loading = true
				getTaskLogList({ pageNum: 1, pageSize: 20 }).then(res => {
					this.list = (res && res.data) ? (res.data.result || res.data.list || []) : []
				}).catch(() => {
					this.list = []
				}).finally(() => {
					this.loading = false
				})
			},
			getModuleTagType(module) {
				switch (module) {
					case '邮件推送': return ''
					case '事务提醒': return 'warning'
					case 'RSS抓取': return 'success'
					case '书签检测': return 'danger'
					default: return 'info'
				}
			},
			formatRelativeTime(time) {
				if (!time) return ''
				const date = new Date(time)
				const now = new Date()
				const diff = now - date
				const minutes = Math.floor(diff / 60000)
				const hours = Math.floor(diff / 3600000)
				const days = Math.floor(diff / 86400000)

				if (minutes < 1) return '刚刚'
				if (minutes < 60) return minutes + '分钟前'
				if (hours < 24) return hours + '小时前'
				if (days === 1) return '昨天'
				if (days < 30) return days + '天前'
				return time
			},
			goToTaskCenter() {
				this.drawer = false
				this.$router.push({ path: '/task/index' })
			}
		}
	}
</script>

<style scoped>
	.task-center { display: flex; flex-direction: column; height: 100%; }
	.task-item { padding: 12px 16px; border-bottom: 1px solid var(--el-border-color-lighter); }
	.task-item:hover { background: var(--el-fill-color-light); }
	.task-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
	.task-time { font-size: 12px; color: #999; }
	.task-name { font-size: 14px; font-weight: 500; margin-bottom: 6px; }
	.task-footer { display: flex; align-items: center; gap: 6px; }
	.task-summary { font-size: 12px; color: #999; }
	.task-footer-link { padding: 12px 16px; text-align: center; border-top: 1px solid var(--el-border-color-lighter); margin-top: auto; }
</style>
