<template>
	<div class="trend-chart-wrap" v-loading="loading">
		<scEcharts height="280px" :option="option"></scEcharts>
	</div>
</template>

<script>
import scEcharts from '@/components/scEcharts'
import request from '@/api/request'

export default {
	name: 'ArticleTrendChart',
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
			request({ url: '/control/trend/articles', method: 'get', params: { days: 30 } }).then(response => {
				const data = response.data || response || []
				if (data && data.length > 0) {
					const dates = data.map(d => d.date)
					const published = data.map(d => d.published)
					const views = data.map(d => d.views)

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
									const unit = item.seriesName === '阅读量' ? ' 次' : ' 篇'
									result += `${item.marker} ${item.seriesName}: <strong>${item.value}</strong>${unit}<br/>`
								})
								return result
							}
						},
						legend: {
							data: ['发布数', '阅读量'],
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
							boundaryGap: true
						}],
						yAxis: [
							{ type: 'value', name: '发布数', minInterval: 1 },
							{ type: 'value', name: '阅读量' }
						],
						series: [
							{ name: '发布数', type: 'bar', data: published, itemStyle: { color: '#409eff' }, barWidth: 12 },
							{ name: '阅读量', type: 'line', yAxisIndex: 1, data: views, smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#e6a23c' } }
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
