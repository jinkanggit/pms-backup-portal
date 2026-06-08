<template>
	<el-row :gutter="20" class="panel-group">
		<el-col :xs="12" :sm="12" :lg="6" class="card-panel-col">
			<div class="card-panel" @click="gotoArticleList">
				<div class="card-panel-icon-wrapper icon-article">
					<el-icon :size="48"><el-icon-edit /></el-icon>
				</div>
				<div class="card-panel-content">
					<div class="card-panel-text">文章数量</div>
					<div class="card-panel-num">{{ stats.articleTotal }}</div>
				</div>
			</div>
		</el-col>
		<el-col :xs="12" :sm="12" :lg="6" class="card-panel-col">
			<div class="card-panel" @click="gotoCategoryList">
				<div class="card-panel-icon-wrapper icon-category">
					<el-icon :size="48"><el-icon-folder /></el-icon>
				</div>
				<div class="card-panel-content">
					<div class="card-panel-text">分类数量</div>
					<div class="card-panel-num">{{ stats.categoryTotal }}</div>
				</div>
			</div>
		</el-col>
		<el-col :xs="12" :sm="12" :lg="6" class="card-panel-col">
			<div class="card-panel" @click="gotoTagList">
				<div class="card-panel-icon-wrapper icon-tag">
					<el-icon :size="48"><el-icon-price-tag /></el-icon>
				</div>
				<div class="card-panel-content">
					<div class="card-panel-text">标签数量</div>
					<div class="card-panel-num">{{ stats.tagTotal }}</div>
				</div>
			</div>
		</el-col>
		<el-col :xs="12" :sm="12" :lg="6" class="card-panel-col">
			<div class="card-panel" @click="gotoOssConfig">
				<div class="card-panel-icon-wrapper icon-oss">
					<el-icon :size="48"><el-icon-coin /></el-icon>
				</div>
				<div class="card-panel-content">
					<div class="card-panel-text">OSS容量</div>
					<div class="card-panel-num" v-if="ossUsage.enabled">{{ ossUsage.usedMB }}/{{ ossUsage.totalMB }}MB</div>
					<div class="card-panel-num" v-else style="font-size:20px;color:#909399;">未启用</div>
				</div>
			</div>
		</el-col>
		<el-col :xs="12" :sm="12" :lg="6" class="card-panel-col">
			<div class="card-panel" @click="$router.push('/event/list')">
				<div class="card-panel-icon-wrapper icon-event-pending">
					<el-icon :size="48"><el-icon-clock /></el-icon>
				</div>
				<div class="card-panel-content">
					<div class="card-panel-text">待处理事务</div>
					<div class="card-panel-num">{{ stats.eventPending || 0 }}</div>
				</div>
			</div>
		</el-col>
		<el-col :xs="12" :sm="12" :lg="6" class="card-panel-col">
			<div class="card-panel" @click="$router.push('/event/list')">
				<div class="card-panel-icon-wrapper icon-event-overdue">
					<el-icon :size="48"><el-icon-warning /></el-icon>
				</div>
				<div class="card-panel-content">
					<div class="card-panel-text">逾期事务</div>
					<div class="card-panel-num" style="color:#F56C6C;">{{ stats.eventOverdue || 0 }}</div>
				</div>
			</div>
		</el-col>
		<el-col :xs="12" :sm="12" :lg="6" class="card-panel-col">
			<div class="card-panel" @click="$router.push('/tools/rssReader')">
				<div class="card-panel-icon-wrapper icon-rss">
					<el-icon :size="48"><el-icon-message /></el-icon>
				</div>
				<div class="card-panel-content">
					<div class="card-panel-text">RSS未读</div>
					<div class="card-panel-num">{{ stats.rssUnread || 0 }}</div>
				</div>
			</div>
		</el-col>
		<el-col :xs="12" :sm="12" :lg="6" class="card-panel-col">
			<div class="card-panel" @click="$router.push('/album/list')">
				<div class="card-panel-icon-wrapper icon-photo">
					<el-icon :size="48"><el-icon-picture /></el-icon>
				</div>
				<div class="card-panel-content">
					<div class="card-panel-text">照片总数</div>
					<div class="card-panel-num">{{ stats.photoTotal || 0 }}</div>
				</div>
			</div>
		</el-col>
	</el-row>
</template>

<script>
import { getTotalNumber } from '@/api/control'
import { getOssUsage } from '@/api/systemConfig'

export default {
	title: "数据统计",
	icon: "el-icon-data-line",
	description: "文章、分类、标签、用户数量统计",
	data() {
		return {
			stats: {
				articleTotal: 0,
				categoryTotal: 0,
				tagTotal: 0,
				userTotal: 0,
				eventPending: 0,
				eventOverdue: 0,
				rssUnread: 0,
				bookmarkTotal: 0,
				photoTotal: 0,
				albumTotal: 0
			},
			ossUsage: {
				enabled: false,
				usedMB: 0,
				totalMB: 0
			}
		}
	},
	created() {
		this.fetchStats()
		this.fetchOssUsage()
	},
	methods: {
		fetchStats() {
			getTotalNumber().then((res) => {
				if (res && res.data) {
					this.stats = res.data
				}
			}).catch(() => {})
		},
		fetchOssUsage() {
			getOssUsage().then((res) => {
				if (res && res.data) {
					this.ossUsage = {
						enabled: res.data.enabled || false,
						usedMB: res.data.usedMB || 0,
						totalMB: res.data.totalMB || 0
					}
				}
			}).catch(() => {})
		},
		gotoArticleList() {
			this.$router.push("/articles/list")
		},
		gotoCategoryList() {
			this.$router.push("/articles/categoryTree")
		},
		gotoTagList() {
			this.$router.push("/articles/tagList")
		},
		gotoOssConfig() {
			this.$router.push("/system/config")
		},
		refresh() {
			this.fetchStats()
			this.fetchOssUsage()
		}
	}
}
</script>

<style lang="scss" scoped>
.panel-group {
	.card-panel-col {
		margin-bottom: 15px;
	}

	.card-panel {
		height: 120px;
		cursor: pointer;
		font-size: 12px;
		position: relative;
		overflow: hidden;
		color: #666;
		background: #fff;
		border-radius: 8px;
		box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all 0.3s ease;
		padding: 0 20px;

		&:hover {
			box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
			transform: translateY(-2px);

			.card-panel-icon-wrapper {
				background: var(--el-color-primary);
				color: #fff;
				transform: scale(1.1);
			}

			.card-panel-content {
				.card-panel-text {
					color: var(--el-color-primary);
				}
			}
		}

		.icon-article {
			background: rgba(64, 201, 198, 0.1);
			color: #40c9c6;
		}

		.icon-category {
			background: rgba(54, 163, 247, 0.1);
			color: #36a3f7;
		}

		.icon-tag {
			background: rgba(244, 81, 108, 0.1);
			color: #f4516c;
		}

		.icon-user {
			background: rgba(52, 191, 163, 0.1);
			color: #34bfa3;
		}

		.icon-oss {
			background: rgba(144, 147, 153, 0.1);
			color: #909399;
		}

		.icon-event-pending {
			background: rgba(230, 162, 60, 0.1);
			color: #E6A23C;
		}

		.icon-event-overdue {
			background: rgba(245, 108, 108, 0.1);
			color: #F56C6C;
		}

		.icon-rss {
			background: rgba(255, 152, 0, 0.1);
			color: #FF9800;
		}

		.icon-photo {
			background: rgba(103, 194, 58, 0.1);
			color: #67C23A;
		}

		&:hover {
			.icon-article,
			.icon-category,
			.icon-tag,
			.icon-user,
			.icon-oss,
			.icon-event-pending,
			.icon-event-overdue,
			.icon-rss,
			.icon-photo {
				background: var(--el-color-primary);
				color: #fff;
			}
		}

		.card-panel-icon-wrapper {
			display: flex;
			align-items: center;
			justify-content: center;
			padding: 18px;
			border-radius: 10px;
			transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
			flex-shrink: 0;
			margin-right: 20px;
		}

		.card-panel-content {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
			justify-content: center;

			.card-panel-text {
				font-size: 14px;
				color: #909399;
				margin-bottom: 6px;
				transition: color 0.3s ease;
			}

			.card-panel-num {
				font-size: 28px;
				font-weight: 700;
				color: #303133;
				line-height: 1;
			}
		}
	}
}

@media (max-width: 768px) {
	.card-panel {
		flex-direction: column;
		text-align: center;
		padding: 15px;

		.card-panel-icon-wrapper {
			margin-right: 0;
			margin-bottom: 12px;
		}

		.card-panel-content {
			align-items: center;
		}
	}
}
</style>
