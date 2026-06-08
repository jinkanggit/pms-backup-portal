<template>
	<div class="chart-wrap" v-loading="loading">
		<scEcharts height="100%" :option="option"></scEcharts>
	</div>
</template>

<script>
import scEcharts from '@/components/scEcharts'
import { getEventStatistics } from '@/api/event'

export default {
	title: "事务状态",
	icon: "el-icon-pie-chart",
	description: "事务状态分布饼图",
	components: {
		scEcharts
	},
	data() {
		return {
			loading: true,
			statistics: {},
			option: {}
		}
	},
	created() {
		this.fetchData()
	},
	methods: {
		fetchData() {
			getEventStatistics().then(response => {
				if (response && response.data) {
					this.statistics = response.data
				}
				this.loading = false
				this.$nextTick(() => {
					this.drawChart()
				})
			}).catch(() => {
				this.loading = false
				this.drawChart()
			})
		},
		refresh() {
			this.loading = true
			this.fetchData()
		},
		drawChart() {
			this.option = {
				tooltip: {
					trigger: 'item',
					formatter: '{b}: {c} ({d}%)'
				},
				legend: {
					orient: 'vertical',
					left: 'left',
					top: 'middle'
				},
				series: [{
					name: '事务状态',
					type: 'pie',
					radius: ['40%', '70%'],
					avoidLabelOverlap: false,
					itemStyle: {
						borderRadius: 10,
						borderColor: '#fff',
						borderWidth: 2
					},
					label: {
						show: true,
						formatter: '{b}: {c}'
					},
					emphasis: {
						label: {
							show: true,
							fontSize: 14,
							fontWeight: 'bold'
						}
					},
					data: [
						{ value: this.statistics.pending || 0, name: '待处理', itemStyle: { color: '#E6A23C' } },
						{ value: this.statistics.inProgress || 0, name: '进行中', itemStyle: { color: '#409EFF' } },
						{ value: this.statistics.completed || 0, name: '已完成', itemStyle: { color: '#67C23A' } },
						{ value: this.statistics.overdue || 0, name: '已逾期', itemStyle: { color: '#F56C6C' } }
					]
				}]
			}
		}
	}
}
</script>

<style scoped>
.chart-wrap {
	height: 100%;
}
</style>
