<template>
	<div class="quick-actions-wrap" v-loading="loading">
		<div class="action-section">
			<div class="section-title">今日待办</div>
			<div class="action-row">
				<span class="action-info">{{ todayPendingCount }} 项待处理</span>
				<el-button type="success" size="small" :disabled="todayPendingCount === 0" @click="completeAllToday">
					一键完成
				</el-button>
			</div>
			<div class="event-tags" v-if="todayEvents.length > 0">
				<el-tag v-for="event in todayEvents.slice(0, 5)" :key="event.id" size="small"
					:type="priorityTagType(event.priority)" effect="plain" class="event-tag"
					@click="completeEvent(event)">
					{{ event.eventTitle }}
					<el-icon style="margin-left: 4px; cursor: pointer;"><el-icon-check /></el-icon>
				</el-tag>
				<span v-if="todayEvents.length > 5" class="more-tip">等{{ todayEvents.length }}项</span>
			</div>
		</div>

		<el-divider style="margin: 12px 0;" />

		<div class="action-section">
			<div class="section-title">快捷操作</div>
			<div class="quick-btns">
				<el-button type="primary" size="small" @click="$router.push({ name: 'eventAdd' })">
					<el-icon style="margin-right: 4px;"><el-icon-plus /></el-icon>新建事务
				</el-button>
				<el-button size="small" @click="$router.push('/articles/add')">
					<el-icon style="margin-right: 4px;"><el-icon-edit /></el-icon>写文章
				</el-button>
				<el-button size="small" @click="$router.push('/tools/rssReader')">
					<el-icon style="margin-right: 4px;"><el-icon-message /></el-icon>RSS阅读
				</el-button>
			</div>
		</div>

		<el-divider style="margin: 12px 0;" />

		<div class="action-section">
			<div class="section-title">数据概览</div>
			<div class="stat-row">
				<div class="stat-item" @click="$router.push('/tools/rssReader')">
					<span class="stat-num">{{ rssUnread }}</span>
					<span class="stat-label">RSS未读</span>
				</div>
				<div class="stat-item" @click="$router.push('/tools/bookmark')">
					<span class="stat-num">{{ bookmarkTotal }}</span>
					<span class="stat-label">书签</span>
				</div>
				<div class="stat-item" @click="$router.push('/album/list')">
					<span class="stat-num">{{ albumTotal }}</span>
					<span class="stat-label">相册</span>
				</div>
			</div>
		</div>
	</div>
</template>

<script>
import { getTodayEvents, completeEvent as completeEventApi } from '@/api/event'
import { getTotalNumber } from '@/api/control'

export default {
	name: 'QuickActions',
	data() {
		return {
			loading: true,
			todayEvents: [],
			todayPendingCount: 0,
			rssUnread: 0,
			bookmarkTotal: 0,
			albumTotal: 0
		}
	},
	created() {
		this.fetchData()
	},
	methods: {
		fetchData() {
			this.loading = true
			// 获取今日事件
			getTodayEvents().then(res => {
				if (res && res.data) {
					const events = Array.isArray(res.data) ? res.data : []
					this.todayEvents = events.filter(e => e.status !== 'COMPLETED')
					this.todayPendingCount = this.todayEvents.length
				}
				this.loading = false
			}).catch(() => {
				this.loading = false
			})

			// 获取统计数据
			getTotalNumber().then(res => {
				if (res && res.data) {
					this.rssUnread = res.data.rssUnread || 0
					this.bookmarkTotal = res.data.bookmarkTotal || 0
					this.albumTotal = res.data.albumTotal || 0
				}
			}).catch(() => {})
		},
		refresh() {
			this.fetchData()
		},
		async completeEvent(event) {
			try {
				await completeEventApi(event.id || event.eventId)
				this.$message.success('事务已完成')
				this.fetchData()
			} catch (e) {
				this.$message.error('操作失败')
			}
		},
		async completeAllToday() {
			try {
				for (const event of this.todayEvents) {
					await completeEventApi(event.id || event.eventId)
				}
				this.$message.success(`已完成 ${this.todayEvents.length} 项事务`)
				this.fetchData()
			} catch (e) {
				this.$message.error('操作失败')
			}
		},
		priorityTagType(val) {
			const map = { URGENT: 'danger', HIGH: 'danger', MEDIUM: 'warning', LOW: 'info' }
			return map[val] || 'info'
		}
	}
}
</script>

<style scoped lang="scss">
.quick-actions-wrap {
	height: 100%;
	padding: 5px 0;
	overflow-y: auto;
}

.action-section {
	.section-title {
		font-size: 13px;
		font-weight: 600;
		color: #303133;
		margin-bottom: 8px;
	}
}

.action-row {
	display: flex;
	align-items: center;
	justify-content: space-between;

	.action-info {
		font-size: 13px;
		color: #606266;
	}
}

.event-tags {
	margin-top: 8px;
	display: flex;
	flex-wrap: wrap;
	gap: 6px;

	.event-tag {
		cursor: pointer;
		max-width: 160px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.more-tip {
		font-size: 12px;
		color: #909399;
		line-height: 24px;
	}
}

.quick-btns {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}

.stat-row {
	display: flex;
	gap: 20px;

	.stat-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		cursor: pointer;
		padding: 8px 12px;
		border-radius: 8px;
		transition: background 0.2s;

		&:hover {
			background: #f5f7fa;
		}

		.stat-num {
			font-size: 22px;
			font-weight: 700;
			color: #303133;
		}

		.stat-label {
			font-size: 12px;
			color: #909399;
			margin-top: 2px;
		}
	}
}
</style>
