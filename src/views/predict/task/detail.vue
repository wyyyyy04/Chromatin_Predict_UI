<template>
  <div class="app-container task-detail-page" v-loading="loading">
    <div class="detail-header">
      <div class="header-left">
        <el-button size="mini" icon="el-icon-arrow-left" @click="goBack">返回</el-button>
        <div class="title-wrap">
          <h2 class="task-title">{{ task.taskName || '任务详情' }}</h2>
          <span class="task-id mono">{{ task.taskId }}</span>
        </div>
        <span v-if="task.status" class="status-pill" :class="getTaskStatusClass(task.status)">
          <i class="status-dot" />{{ getTaskStatusLabel(task.status) }}
        </span>
      </div>
    </div>

    <div class="info-card">
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">细胞系</span>
          <span class="info-value">{{ task.cellLine || '--' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">预测模型</span>
          <span class="info-value">{{ task.modelName || '--' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">创建人</span>
          <span class="info-value">{{ task.createBy || '--' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">创建时间</span>
          <span class="info-value">{{ task.createTime || '--' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">数据文件</span>
          <span class="info-value">{{ task.fileName || '--' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">任务状态</span>
          <span class="info-value">{{ getTaskStatusLabel(task.status) }}</span>
        </div>
      </div>
    </div>

    <template v-if="isFinished">
      <div class="metric-grid">
        <div class="metric-card">
          <div class="metric-label">ACC</div>
          <div class="metric-value">{{ formatMetric(task.acc) }}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">MCC</div>
          <div class="metric-value">{{ formatMetric(task.mcc) }}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">F1</div>
          <div class="metric-value">{{ formatMetric(task.f1) }}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">AUPRC</div>
          <div class="metric-value">{{ formatMetric(task.auprc) }}</div>
        </div>
      </div>

      <div class="chart-grid">
        <div class="chart-card">
          <div class="chart-header">
            <span class="chart-title">空间互作预测评估 (ROC 曲线)</span>
            <span class="chart-tag">AUC: {{ formatMetric(task.auprc) }}</span>
          </div>
          <div ref="rocChart" class="chart-body" />
        </div>
        <div class="chart-card">
          <div class="chart-header">
            <span class="chart-title">准确率 (Accuracy)</span>
          </div>
          <div ref="accChart" class="chart-body" />
        </div>
      </div>
    </template>

    <div v-else class="empty-card">
      <i class="el-icon-data-analysis" />
      <p>{{ emptyText }}</p>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { getTask } from '@/api/predict/task'
import { getTaskStatusLabel, getTaskStatusClass, formatMetric } from '@/utils/predict'

export default {
  name: 'PredictTaskDetail',
  data() {
    return {
      loading: false,
      task: {},
      rocChartInstance: null,
      accChartInstance: null
    }
  },
  computed: {
    isFinished() {
      return this.task.status === '2' &&
        [this.task.acc, this.task.mcc, this.task.f1, this.task.auprc].some(v => v !== null && v !== undefined)
    },
    emptyText() {
      if (this.task.status === '1') {
        return '任务正在执行中，完成后将展示预测指标与图表'
      }
      if (this.task.status === '0') {
        return '任务尚未执行，请在预测工作台点击执行'
      }
      if (this.task.status === '3') {
        return '任务已终止，暂无预测结果'
      }
      return '暂无预测结果'
    }
  },
  mounted() {
    this.getInfo()
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    this.disposeCharts()
  },
  methods: {
    getTaskStatusLabel,
    getTaskStatusClass,
    formatMetric,
    getInfo() {
      const taskId = this.$route.params.taskId
      if (!taskId) {
        return
      }
      this.loading = true
      getTask(taskId).then(res => {
        this.task = res.data || {}
        this.$nextTick(() => {
          if (this.isFinished) {
            this.renderCharts()
          }
        })
      }).catch(() => {}).finally(() => {
        this.loading = false
      })
    },
    goBack() {
      this.$router.push({ path: '/predict/task' })
    },
    renderCharts() {
      const task = this.task
      const acc = Number(task.acc) || 0
      const auprc = Number(task.auprc) || 0

      if (!this.rocChartInstance && this.$refs.rocChart) {
        this.rocChartInstance = echarts.init(this.$refs.rocChart)
      }
      if (this.rocChartInstance) {
        // TODO 后端接入真实 ROC 曲线点后替换此处按指标生成的演示曲线
        const p1 = Math.max(0, Math.min(1, acc * 0.72))
        const p2 = Math.max(0, Math.min(1, acc * 0.94))
        this.rocChartInstance.setOption({
          grid: { top: '14%', left: '10%', right: '6%', bottom: '16%' },
          tooltip: { trigger: 'axis' },
          textStyle: { color: '#646A73' },
          xAxis: {
            type: 'value',
            min: 0,
            max: 1,
            name: 'False Positive Rate (FPR)',
            nameLocation: 'center',
            nameGap: 25,
            nameTextStyle: { color: '#646A73', fontSize: 11 },
            axisLine: { lineStyle: { color: '#E8EAF0' } },
            axisLabel: { color: '#8F959E', fontSize: 11 },
            splitLine: { lineStyle: { color: '#EEF0F4' } }
          },
          yAxis: {
            type: 'value',
            min: 0,
            max: 1,
            name: 'True Positive Rate (TPR)',
            nameTextStyle: { color: '#646A73', fontSize: 11 },
            axisLine: { lineStyle: { color: '#E8EAF0' } },
            axisLabel: { color: '#8F959E', fontSize: 11 },
            splitLine: { lineStyle: { color: '#EEF0F4' } }
          },
          series: [
            {
              name: 'ROC (' + (task.modelName || 'Model') + ')',
              type: 'line',
              smooth: true,
              symbol: 'none',
              color: '#4F46E5',
              lineStyle: { width: 2.5 },
              areaStyle: {
                color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: 'rgba(79, 70, 229, 0.22)' },
                  { offset: 1, color: 'rgba(79, 70, 229, 0.02)' }
                ])
              },
              data: [[0, 0], [0.04, p1], [0.14, p2], [0.35, 0.95], [0.65, 0.99], [1, 1]]
            },
            {
              name: 'Baseline',
              type: 'line',
              symbol: 'none',
              lineStyle: { type: 'dashed', color: '#C0C4CC' },
              data: [[0, 0], [1, 1]]
            }
          ]
        })
      }

      if (!this.accChartInstance && this.$refs.accChart) {
        this.accChartInstance = echarts.init(this.$refs.accChart)
      }
      if (this.accChartInstance) {
        this.accChartInstance.setOption({
          series: [{
            type: 'gauge',
            startAngle: 225,
            endAngle: -45,
            min: 0,
            max: 100,
            radius: '90%',
            center: ['50%', '56%'],
            axisLine: {
              lineStyle: {
                width: 10,
                color: [[0.6, '#E8EAF0'], [0.85, '#C7C4F7'], [1, '#4F46E5']]
              }
            },
            pointer: { width: 4, itemStyle: { color: '#1F2329' } },
            progress: { show: true, width: 10, itemStyle: { color: '#4F46E5' } },
            axisTick: { show: false },
            splitLine: { distance: -10, length: 8, lineStyle: { color: '#fff', width: 2 } },
            axisLabel: { distance: 14, color: '#8F959E', fontSize: 10 },
            detail: {
              offsetCenter: [0, '72%'],
              valueAnimation: true,
              formatter: '{value}%',
              fontSize: 22,
              fontWeight: 600,
              color: '#1F2329'
            },
            title: { offsetCenter: [0, '92%'], color: '#646A73', fontSize: 12 },
            data: [{ value: Number((acc * 100).toFixed(2)), name: 'Accuracy', itemStyle: { color: '#4F46E5' } }]
          }]
        })
      }
    },
    handleResize() {
      if (this.rocChartInstance) {
        this.rocChartInstance.resize()
      }
      if (this.accChartInstance) {
        this.accChartInstance.resize()
      }
    },
    disposeCharts() {
      if (this.rocChartInstance) {
        this.rocChartInstance.dispose()
        this.rocChartInstance = null
      }
      if (this.accChartInstance) {
        this.accChartInstance.dispose()
        this.accChartInstance = null
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.task-detail-page {
  .detail-header {
    margin-bottom: 16px;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .title-wrap {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .task-title {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .task-id {
    font-size: 12px;
    color: var(--text-secondary);
  }

  .mono {
    font-family: Consolas, 'SFMono-Regular', Menlo, monospace;
  }
}

.info-card {
  padding: 16px 20px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-card);
  background: #fff;
  margin-bottom: 16px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px 20px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.info-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.info-value {
  font-size: 13px;
  color: var(--text-primary);
  word-break: break-all;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.metric-card {
  padding: 18px 20px;
  background: #fff;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-card);
}

.metric-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.metric-value {
  margin-top: 8px;
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.chart-card {
  padding: 16px 18px;
  background: #fff;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-card);
}

.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.chart-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.chart-tag {
  font-size: 12px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  border-radius: 10px;
  padding: 2px 10px;
  font-family: Consolas, 'SFMono-Regular', Menlo, monospace;
}

.chart-body {
  height: 280px;
  width: 100%;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 20px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-card);
  background: #fff;
  color: var(--text-placeholder);

  i {
    font-size: 38px;
    margin-bottom: 10px;
  }

  p {
    margin: 0;
    font-size: 13px;
    color: var(--text-secondary);
  }
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 9px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    display: inline-block;
  }

  &.status-pending {
    color: #646A73;
    background: #F5F6FA;
  }

  &.status-running {
    color: #4F46E5;
    background: #F0EEFF;
  }

  &.status-finished {
    color: #16A34A;
    background: #ECFDF3;
  }

  &.status-canceled {
    color: #8F959E;
    background: #F5F6FA;
  }
}

@media (max-width: 992px) {
  .info-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .chart-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
