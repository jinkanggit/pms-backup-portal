<template>
	<div class="chart-wrap" v-loading="loading">
		<scEcharts height="100%" :option="option"></scEcharts>
	</div>
</template>

<script>
import scEcharts from '@/components/scEcharts'
import { getArticleTotalInLastWeek } from '@/api/control'

export default {
	title: "文章数量",
	icon: "el-icon-data-analysis",
	description: "近一周文章发布数量统计",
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
			getArticleTotalInLastWeek().then((res) => {
				if (res && res.code === 200 && res.data && res.data.length > 0) {
					const names = []
					const values = []
					res.data.forEach(element => {
						names.push(element.name)
						values.push(element.value)
					})
					this.option = {
						tooltip: {
							trigger: 'axis',
							axisPointer: { type: 'shadow' }
						},
						grid: {
							left: '3%',
							right: '4%',
							bottom: '3%',
							containLabel: true
						},
						xAxis: [{
							type: 'category',
							data: names,
							axisTick: { alignWithLabel: true }
						}],
						yAxis: [{ type: 'value' }],
						series: [{
							name: '文章数量',
							type: 'bar',
							barWidth: '60%',
							data: values,
							itemStyle: {
								borderRadius: [4, 4, 0, 0],
								color: {
									type: 'linear',
									x: 0, y: 0, x2: 0, y2: 1,
									colorStops: [
										{ offset: 0, color: '#409EFF' },
										{ offset: 1, color: '#79bbff' }
									]
								}
							}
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
		refresh() {
			this.loading = true
			this.fetchData()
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
		}
	}
}
</script>

<style scoped>
.chart-wrap {
	height: 100%;
}
</style>
