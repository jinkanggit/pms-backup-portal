<template>
	<el-card class="box-card">
		<template #header>
			<div class="clearfix">
				<span>任务中心</span>
			</div>
		</template>

		<!-- 统计卡片 -->
		<el-row :gutter="20" class="stat-row">
			<el-col :span="6">
				<el-card shadow="hover" class="stat-card">
					<div class="stat-content">
						<el-icon :size="32" color="#409EFF"><el-icon-data-board /></el-icon>
						<div class="stat-info">
							<div class="stat-value">{{ stats.totalCount || 0 }}</div>
							<div class="stat-label">今日执行总数</div>
						</div>
					</div>
				</el-card>
			</el-col>
			<el-col :span="6">
				<el-card shadow="hover" class="stat-card">
					<div class="stat-content">
						<el-icon :size="32" color="#67C23A"><el-icon-circle-check /></el-icon>
						<div class="stat-info">
							<div class="stat-value">{{ stats.successCount || 0 }}</div>
							<div class="stat-label">成功次数</div>
						</div>
					</div>
				</el-card>
			</el-col>
			<el-col :span="6">
				<el-card shadow="hover" class="stat-card">
					<div class="stat-content">
						<el-icon :size="32" color="#F56C6C"><el-icon-circle-close /></el-icon>
						<div class="stat-info">
							<div class="stat-value">{{ stats.failCount || 0 }}</div>
							<div class="stat-label">失败次数</div>
						</div>
					</div>
				</el-card>
			</el-col>
			<el-col :span="6">
				<el-card shadow="hover" class="stat-card">
					<div class="stat-content">
						<el-icon :size="32" color="#E6A23C"><el-icon-loading /></el-icon>
						<div class="stat-info">
							<div class="stat-value">{{ stats.runningCount || 0 }}</div>
							<div class="stat-label">运行中</div>
						</div>
					</div>
				</el-card>
			</el-col>
		</el-row>

		<!-- 筛选区域 -->
		<el-row :gutter="10" class="filter-row">
			<el-col :span="6">
				<el-select v-model="listQuery.module" placeholder="模块" clearable>
					<el-option label="全部" value=""></el-option>
					<el-option label="邮件推送" value="邮件推送"></el-option>
					<el-option label="事务提醒" value="事务提醒"></el-option>
					<el-option label="RSS抓取" value="RSS抓取"></el-option>
					<el-option label="书签检测" value="书签检测"></el-option>
				</el-select>
			</el-col>
			<el-col :span="6">
				<el-select v-model="listQuery.status" placeholder="状态" clearable>
					<el-option label="全部" value=""></el-option>
					<el-option label="SUCCESS" value="SUCCESS"></el-option>
					<el-option label="FAILED" value="FAILED"></el-option>
				</el-select>
			</el-col>
			<el-col :span="4">
				<el-button type="primary" @click="handleFilter">搜索</el-button>
				<el-button @click="resetFilter">重置</el-button>
			</el-col>
		</el-row>

		<!-- 表格 -->
		<el-table v-loading="listLoading" :data="list" fit highlight-current-row style="width: 100%;">
			<el-table-column align="center" label="模块" width="120">
				<template #default="scope">
					<el-tag :type="getModuleTagType(scope.row.module)" size="small">{{ scope.row.module }}</el-tag>
				</template>
			</el-table-column>

			<el-table-column align="center" label="任务名称" prop="taskName" show-overflow-tooltip>
			</el-table-column>

			<el-table-column align="center" label="执行时间" width="180">
				<template #default="scope">
					<span>{{ scope.row.executeTime }}</span>
				</template>
			</el-table-column>

			<el-table-column align="center" label="耗时" width="100">
				<template #default="scope">
					<span>{{ scope.row.duration ? scope.row.duration + 'ms' : '-' }}</span>
				</template>
			</el-table-column>

			<el-table-column align="center" label="状态" width="100">
				<template #default="scope">
					<el-tag :type="scope.row.status === 'SUCCESS' ? 'success' : 'danger'" size="small">
						{{ scope.row.status }}
					</el-tag>
				</template>
			</el-table-column>

			<el-table-column align="center" label="结果摘要" prop="resultSummary" show-overflow-tooltip>
			</el-table-column>

			<el-table-column align="center" label="操作" width="120">
				<template #default="scope">
					<el-button type="primary" link @click="showDetail(scope.row)">查看详情</el-button>
				</template>
			</el-table-column>
		</el-table>

		<!-- 分页 -->
		<el-pagination
			class="pagination-container"
			background
			@size-change="handleSizeChange"
			@current-change="handleCurrentChange"
			v-model:current-page="listQuery.pageNum"
			v-model:page-size="listQuery.pageSize"
			:total="count"
			:page-sizes="[10, 20, 30, 50]"
			layout="total, sizes, prev, pager, next, jumper"
		/>
	</el-card>

	<!-- 详情弹窗 -->
	<el-dialog v-model="detailVisible" title="任务执行详情" width="600px" destroy-on-close>
		<el-descriptions :column="1" border v-if="detailData">
			<el-descriptions-item label="模块">{{ detailData.module }}</el-descriptions-item>
			<el-descriptions-item label="任务名称">{{ detailData.taskName }}</el-descriptions-item>
			<el-descriptions-item label="执行时间">{{ detailData.executeTime }}</el-descriptions-item>
			<el-descriptions-item label="耗时">{{ detailData.duration ? detailData.duration + 'ms' : '-' }}</el-descriptions-item>
			<el-descriptions-item label="状态">
				<el-tag :type="detailData.status === 'SUCCESS' ? 'success' : 'danger'" size="small">{{ detailData.status }}</el-tag>
			</el-descriptions-item>
			<el-descriptions-item label="结果摘要">{{ detailData.resultSummary || '-' }}</el-descriptions-item>
			<el-descriptions-item label="详细结果">
				<pre class="detail-result">{{ detailData.resultDetail || '-' }}</pre>
			</el-descriptions-item>
			<el-descriptions-item label="错误信息" v-if="detailData.errorMessage">
				<pre class="detail-error">{{ detailData.errorMessage }}</pre>
			</el-descriptions-item>
		</el-descriptions>
	</el-dialog>
</template>

<script>
	import { getTaskLogList, getTaskLogStats } from '@/api/taskExecutionLog'

	export default {
		name: 'TaskCenter',
		created() {
			this.getList()
			this.getStats()
		},
		data() {
			return {
				list: [],
				listLoading: true,
				count: 0,
				listQuery: {
					pageNum: 1,
					pageSize: 10,
					module: '',
					status: ''
				},
				stats: {
					totalCount: 0,
					successCount: 0,
					failCount: 0,
					runningCount: 0
				},
				detailVisible: false,
				detailData: null
			}
		},
		methods: {
			getList() {
				this.listLoading = true
				var params = {
					pageNum: this.listQuery.pageNum,
					pageSize: this.listQuery.pageSize
				}
				if (this.listQuery.module) {
					params.module = this.listQuery.module
				}
				if (this.listQuery.status) {
					params.status = this.listQuery.status
				}
				getTaskLogList(params).then(response => {
					this.list = (response && response.data) ? (response.data.result || response.data.list || []) : []
					this.count = (response && response.data) ? (response.data.totalSize || response.data.total || 0) : 0
					this.listLoading = false
				}).catch(() => {
					this.list = []
					this.count = 0
					this.listLoading = false
				})
			},
			getStats() {
				getTaskLogStats().then(response => {
					if (response && response.data) {
						this.stats = response.data
					}
				}).catch(() => {})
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
			handleFilter() {
				this.listQuery.pageNum = 1
				this.getList()
			},
			resetFilter() {
				this.listQuery.module = ''
				this.listQuery.status = ''
				this.listQuery.pageNum = 1
				this.getList()
			},
			handleCurrentChange(page) {
				this.listQuery.pageNum = page
				this.getList()
			},
			handleSizeChange(size) {
				this.listQuery.pageSize = size
				this.getList()
			},
			showDetail(row) {
				this.detailData = row
				this.detailVisible = true
			}
		}
	}
</script>

<style rel="stylesheet/scss" lang="scss" scoped>
.pagination-container {
	float: right;
	margin-top: 1.25rem;
	margin-bottom: 1.25rem;
}
.box-card {
	width: 98%;
	margin: 1%;
}
.clearfix:before,
.clearfix:after {
	display: table;
	content: '';
}
.clearfix:after {
	clear: both;
}
.clearfix span {
	font-weight: 600;
}
.stat-row {
	margin-bottom: 20px;
}
.stat-card {
	text-align: center;
}
.stat-content {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 16px;
}
.stat-info {
	text-align: left;
}
.stat-value {
	font-size: 24px;
	font-weight: 600;
}
.stat-label {
	font-size: 13px;
	color: #999;
	margin-top: 4px;
}
.filter-row {
	margin-bottom: 20px;
}
.detail-result, .detail-error {
	white-space: pre-wrap;
	word-break: break-all;
	margin: 0;
	font-size: 13px;
	max-height: 300px;
	overflow-y: auto;
}
.detail-error {
	color: #F56C6C;
}
</style>
