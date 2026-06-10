<template>
	<div class="trend-chart-wrap" v-loading="loading">
		<scEcharts height="280px" :option="option"></scEcharts>
	</div>
</template>

<script>
import scEcharts from '@/components/scEcharts'
import request from '@/api/request'

export default {
	name: 'EventTrendChart',
	components: {
		scEcharts
	},
	data() {
		return {
			loading: true,
			option: {}
		}
	},
	created() {
		this.fetchData()
	},
	methods: {
		fetchData() {
			this.loading = true
			request({ url: '/control/trend/events', method: 'get', params: { days: 30 } }).then(response => {
				const data = response.data || response || []
				if (data && data.length > 0) {
					const dates = data.map(d => d.date)
					const completed = data.map(d => d.completed)
					const created = data.map(d => d.created)
					const overdue = data.map(d => d.overdue)

					this.option = {
						tooltip: {
							trigger: 'axis',
							show: true,
							axisPointer: {
								type: 'cross',
								lineStyle: {
									color: '#999'
								}
							},
							formatter: function(params) {
								let result = `${params[0].name}<br/>`
								params.forEach(item => {
									result += `${item.marker} ${item.seriesName}: <strong>${item.value}</strong> 个<br/>`
								})
								return result
							}
						},
						legend: {
							data: ['新增', '完成', '逾期'],
							top: 5
						},
						grid: {
							left: '5%',
							right: '5%',
							bottom: '10%',
							top: '15%',
							containLabel: true
						},
						xAxis: [{
							type: 'category',
							data: dates,
							boundaryGap: false
						}],
						yAxis: [{
							type: 'value',
							minInterval: 1
						}],
						series: [
							{ name: '新增', type: 'line', data: created, smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#409eff' } },
							{ name: '完成', type: 'line', data: completed, smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#67c23a' } },
							{ name: '逾期', type: 'line', data: overdue, smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#f56c6c' } }
						]
					}
				} else {
					this.showEmpty()
				}
				this.loading = false
			}).catch(() => {
				this.showEmpty()
				this.loading = false
			})
		},
		showEmpty() {
			this.option = {
				title: {
					textStyle: { color: '#C0C4CC', fontSize: 14 },
					text: '暂无数据',
					left: 'center',
					top: 'center'
				},
				xAxis: { show: false },
				yAxis: { show: false },
				series: []
			}
		},
		refresh() {
			this.loading = true
			this.fetchData()
		}
	}
}
</script>

<style scoped>
.trend-chart-wrap {
	height: 100%;
}
</style>
