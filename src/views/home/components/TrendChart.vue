<template>
	<div class="trend-chart-wrap" v-loading="loading">
		<scEcharts height="280px" :option="option"></scEcharts>
	</div>
</template>

<script>
import scEcharts from '@/components/scEcharts'
import { getArticleTotalInLastWeek } from '@/api/control'

export default {
	name: 'TrendChart',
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
			// 获取近7天文章数据
			getArticleTotalInLastWeek().then(res => {
				if (res && res.code === 200 && res.data && res.data.length > 0) {
					const dates = []
					const articleValues = []
					res.data.forEach(item => {
						// 格式化日期显示
						const dateStr = item.name
						dates.push(this.formatDateLabel(dateStr))
						articleValues.push(item.value)
					})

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
								const data = params[0]
								return `${data.name}<br/>${data.seriesName}: <strong>${data.value}</strong> 篇`
							}
						},
						legend: {
							data: ['文章发布'],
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
						series: [{
							name: '文章发布',
							type: 'line',
							smooth: true,
							data: articleValues,
							areaStyle: {
								color: {
									type: 'linear',
									x: 0, y: 0, x2: 0, y2: 1,
									colorStops: [
										{ offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
										{ offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
									]
								}
							},
							lineStyle: { color: '#409EFF', width: 2 },
							itemStyle: { color: '#409EFF' }
						}]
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
		formatDateLabel(dateStr) {
			if (!dateStr) return ''
			// dateStr format: YYYYMMDD or YYYY-MM-DD
			const clean = dateStr.replace(/-/g, '')
			if (clean.length === 8) {
				const month = clean.substring(4, 6)
				const day = clean.substring(6, 8)
				return `${month}/${day}`
			}
			return dateStr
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
