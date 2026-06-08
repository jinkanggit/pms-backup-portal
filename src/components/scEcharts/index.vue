<template>
	<div ref="scEcharts" class="sc-echarts-container"></div>
</template>

<script>
	import * as echarts from 'echarts';
	import T from './echarts-theme-T.js';
	echarts.registerTheme('T', T);
	const unwarp = (obj) => obj && (obj.__v_raw || obj.valueOf() || obj);

	export default {
		...echarts,
		name: "scEcharts",
		props: {
			height: { type: String, default: "100%" },
			width: { type: String, default: "100%" },
			nodata: {type: Boolean, default: false },
			option: { type: Object, default: () => {} }
		},
		data() {
			return {
				isActivat: false,
				myChart: null,
				resizeObserver: null
			}
		},
		watch: {
			option: {
				deep:true,
				handler (v) {
					if (this.myChart) {
						unwarp(this.myChart).setOption(v, true);
					}
				}
			}
		},
		computed: {
			myOptions: function() {
				return this.option || {};
			}
		},
		activated(){
			if(!this.isActivat){
				this.$nextTick(() => {
					this.myChart.resize()
				})
			}
		},
		deactivated(){
			this.isActivat = false;
		},
		mounted(){
			this.isActivat = true;
			this.$nextTick(() => {
				this.draw();
			})
		},
		beforeUnmount() {
			if (this.resizeObserver) {
				this.resizeObserver.disconnect();
			}
			if (this.myChart) {
				this.myChart.dispose();
				this.myChart = null;
			}
		},
		methods: {
			draw(){
				if (!this.$refs.scEcharts) return;
				
				var myChart = echarts.init(this.$refs.scEcharts, 'T');
				myChart.setOption(this.myOptions);
				this.myChart = myChart;

				this.resizeObserver = new ResizeObserver(() => {
					if (this.myChart) {
						this.myChart.resize();
					}
				});
				this.resizeObserver.observe(this.$refs.scEcharts);
			}
		}
	}
</script>

<style scoped>
.sc-echarts-container {
	width: 100%;
	height: 100%;
	min-height: 200px;
}
</style>
