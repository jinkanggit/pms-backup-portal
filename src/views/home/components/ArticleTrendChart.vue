<template>
  <div ref="chartRef" style="width:100%;height:100%"></div>
</template>

<script>
import * as echarts from 'echarts'
import request from '@/api/request'

export default {
  name: 'ArticleTrendChart',
  data() {
    return { chart: null }
  },
  mounted() {
    this.initChart()
    this.loadData()
  },
  beforeUnmount() {
    if (this.chart) this.chart.dispose()
  },
  methods: {
    initChart() {
      this.chart = echarts.init(this.$refs.chartRef)
      window.addEventListener('resize', () => this.chart && this.chart.resize())
    },
    loadData() {
      request({ url: '/control/trend/articles', method: 'get', params: { days: 30 } }).then(response => {
        const data = response.data || response || []
        this.renderChart(data)
      }).catch(() => {})
    },
    renderChart(data) {
      const dates = data.map(d => d.date)
      const published = data.map(d => d.published)
      const views = data.map(d => d.views)
      this.chart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['发布数', '阅读量'], bottom: 0, textStyle: { fontSize: 11 } },
        grid: { left: 40, right: 40, top: 20, bottom: 40 },
        xAxis: { type: 'category', data: dates, axisLabel: { fontSize: 10, rotate: 30 } },
        yAxis: [
          { type: 'value', name: '发布数', minInterval: 1, axisLabel: { fontSize: 10 } },
          { type: 'value', name: '阅读量', axisLabel: { fontSize: 10 } }
        ],
        series: [
          { name: '发布数', type: 'bar', data: published, itemStyle: { color: '#409eff' }, barWidth: 12 },
          { name: '阅读量', type: 'line', yAxisIndex: 1, data: views, smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#e6a23c' } }
        ]
      })
    },
    refresh() {
      this.loadData()
    }
  }
}
</script>
