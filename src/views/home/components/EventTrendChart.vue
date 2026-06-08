<template>
  <div ref="chartRef" style="width:100%;height:100%"></div>
</template>

<script>
import * as echarts from 'echarts'
import request from '@/api/request'

export default {
  name: 'EventTrendChart',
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
      request({ url: '/control/trend/events', method: 'get', params: { days: 30 } }).then(response => {
        const data = response.data || response || []
        this.renderChart(data)
      }).catch(() => {})
    },
    renderChart(data) {
      const dates = data.map(d => d.date)
      const completed = data.map(d => d.completed)
      const created = data.map(d => d.created)
      const overdue = data.map(d => d.overdue)
      this.chart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['新增', '完成', '逾期'], bottom: 0, textStyle: { fontSize: 11 } },
        grid: { left: 40, right: 20, top: 20, bottom: 40 },
        xAxis: { type: 'category', data: dates, axisLabel: { fontSize: 10, rotate: 30 } },
        yAxis: { type: 'value', minInterval: 1, axisLabel: { fontSize: 10 } },
        series: [
          { name: '新增', type: 'line', data: created, smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#409eff' } },
          { name: '完成', type: 'line', data: completed, smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#67c23a' } },
          { name: '逾期', type: 'line', data: overdue, smooth: true, lineStyle: { width: 2 }, itemStyle: { color: '#f56c6c' } }
        ]
      })
    },
    refresh() {
      this.loadData()
    }
  }
}
</script>
