<template>
	<div class="chart-wrap" v-loading="loading">
		<scEcharts height="100%" :option="option"></scEcharts>
	</div>
</template>

<script>
import scEcharts from '@/components/scEcharts'
import { getProportionOfCategories } from '@/api/control'

export default {
	name: 'CategoryPie',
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
			getProportionOfCategories().then(res => {
				if (res && res.code === 200 && res.data && res.data.length > 0) {
					const chartData = res.data.map(item => ({
						name: item.name,
						value: item.value
					}))
					this.option = {
						tooltip: {
							trigger: 'item',
							formatter: '{b}: {c}篇 ({d}%)'
						},
						legend: {
							orient: 'vertical',
							left: 'left',
							top: 'middle'
						},
						series: [{
							name: '分类占比',
							type: 'pie',
							radius: ['35%', '65%'],
							avoidLabelOverlap: false,
							itemStyle: {
								borderRadius: 8,
								borderColor: '#fff',
								borderWidth: 2
							},
							label: {
								show: true,
								formatter: '{b}: {c}篇'
							},
							emphasis: {
								label: {
									show: true,
									fontSize: 14,
									fontWeight: 'bold'
								}
							},
							data: chartData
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
		refresh() {
			this.loading = true
			this.fetchData()
		}
	}
}
</script>

<style scoped>
.chart-wrap {
	height: 100%;
}
</style>
